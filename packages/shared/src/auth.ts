export type UserRole = 'super_admin' | 'stadium_manager';

/** GET /auth/me */
export interface AuthUser {
  id: string;
  email: string;
  username: string;
  role: UserRole;
  /** Вошёл с временным паролем: до смены остальные запросы дают 403. */
  mustChangePassword: boolean;
}

/** POST /auth/login. Токен уходит в httpOnly-cookie, фронт его не хранит. */
export interface LoginRequest {
  email: string;
  password: string;
}

/** POST /auth/register */
export interface RegisterRequest extends LoginRequest {
  username: string;
}

/** POST /auth/password */
export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export const PASSWORD_MIN_LENGTH = 8;
