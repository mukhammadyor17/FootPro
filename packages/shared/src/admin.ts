import type { ManagerStadium, StadiumStatus } from './manager.js';

// Админка: только роль super_admin.

/** GET /admin/stadiums?status= */
export interface AdminStadium extends ManagerStadium {
  fieldsCount: number;
  manager: {
    id: string;
    email: string;
    username: string;
    isBlocked: boolean;
  };
  /** ISO 8601 */
  createdAt: string;
}

/** PATCH /stadiums/:id/reject */
export interface RejectStadiumRequest {
  reason: string;
}

export const REJECTION_REASON_MIN = 5;
export const REJECTION_REASON_MAX = 500;

/** GET /admin/users — менеджеры стадионов. */
export interface AdminUser {
  id: string;
  email: string;
  username: string;
  /** ISO 8601; null — не заблокирован */
  blockedAt: string | null;
  createdAt: string;
  stadium: { id: string; name: string; status: StadiumStatus } | null;
}
