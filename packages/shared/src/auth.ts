export type UserRole = 'super_admin' | 'stadium_manager';

/** GET /auth/me */
export interface AuthUser {
  id: string;
  email: string;
  username: string;
  role: UserRole;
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
