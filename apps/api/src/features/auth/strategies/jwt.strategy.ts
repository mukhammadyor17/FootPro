import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { CurrentUserPayload } from '../../../shared/decorators/current-user.decorator';
import { UsersService } from '../../users/users.service';
import { readSessionCookie } from '../session-cookie';

interface JwtPayload {
  sub: string;
  /** Секунды */
  iat: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly usersService: UsersService) {
    super({
      // Фронт — cookie, Swagger и тесты — заголовок Authorization.
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        readSessionCookie,
      ]),
      ignoreExpiration: false,
      // Гарантирован validateEnv() в main.ts, вызывается до старта Nest-приложения
      secretOrKey: process.env.JWT_SECRET!,
    });
  }

  /** Пользователь читается из базы: удалённый, заблокированный или сменивший роль теряет доступ сразу. */
  async validate(payload: JwtPayload): Promise<CurrentUserPayload> {
    const user = await this.usersService.findById(payload.sub);
    // iat округлён до секунд — округляем и границу.
    const validFrom = Math.floor(
      (user?.sessionsValidFrom?.getTime() ?? 0) / 1000,
    );
    if (!user || user.blockedAt || payload.iat < validFrom) {
      throw new UnauthorizedException();
    }
    return {
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
    };
  }
}
