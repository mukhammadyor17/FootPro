import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import type { User } from '../users/entities/user.entity';
import { hashPassword } from './password';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { LoginResponse } from './types/login-response.interface';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('Account with this email already exists');
    }

    const passwordHash = await hashPassword(dto.password);
    const user = await this.usersService.create(
      dto.email,
      passwordHash,
      dto.username,
    );

    return {
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.role,
      createdAt: user.createdAt,
    };
  }

  async login(dto: LoginDto): Promise<LoginResponse> {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatches = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Только после верного пароля: иначе ответ выдал бы, что аккаунт существует.
    if (user.blockedAt) {
      throw new ForbiddenException('Account is blocked');
    }

    const accessToken = await this.signToken(user);

    return {
      access_token: accessToken,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
        isSystem: user.isSystem,
        createdAt: user.createdAt,
      },
    };
  }

  /** Прежние сессии завершаются; возвращает токен для текущей. */
  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
  ): Promise<string> {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException();
    }
    if (!(await bcrypt.compare(dto.currentPassword, user.passwordHash))) {
      throw new BadRequestException('Current password is wrong');
    }
    if (dto.newPassword === dto.currentPassword) {
      throw new ConflictException('New password must differ');
    }

    await this.usersService.setPassword(
      user,
      await hashPassword(dto.newPassword),
      { temporary: false },
    );
    return this.signToken(user);
  }

  private signToken(
    user: Pick<User, 'id' | 'email' | 'username' | 'role'>,
  ): Promise<string> {
    return this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      username: user.username,
      role: user.role,
    });
  }
}
