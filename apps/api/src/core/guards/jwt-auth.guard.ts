import {
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { ALLOW_TEMPORARY_PASSWORD_KEY } from '../../shared/decorators/allow-temporary-password.decorator';
import type { CurrentUserPayload } from '../../shared/decorators/current-user.decorator';
import { IS_PUBLIC_KEY } from '../../shared/decorators/public.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    return super.canActivate(context);
  }

  /** С временным паролем доступны только «кто я» и смена пароля. */
  handleRequest<TUser>(
    err: unknown,
    user: TUser,
    info: unknown,
    context: ExecutionContext,
  ): TUser {
    const authenticated = super.handleRequest<TUser & CurrentUserPayload>(
      err,
      user,
      info,
      context,
    );
    const allowed = this.reflector.getAllAndOverride<boolean>(
      ALLOW_TEMPORARY_PASSWORD_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (authenticated.mustChangePassword && !allowed) {
      throw new ForbiddenException('Password change required');
    }
    return authenticated;
  }
}
