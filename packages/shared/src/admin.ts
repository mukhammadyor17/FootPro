import type {
  ManagerBooking,
  ManagerBookingsQuery,
  ManagerStadium,
  StadiumInput,
  StadiumStatus,
} from './manager.js';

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

/** POST /admin/users, PATCH /admin/users/:id */
export interface AdminUserInput {
  email: string;
  username: string;
}

/** Временный пароль виден один раз — в этом ответе. */
export interface TemporaryPassword {
  temporaryPassword: string;
}

/** POST /admin/stadiums: публикуется сразу. Нужен ровно один из managerId и newManager. */
export interface AdminCreateStadiumRequest extends StadiumInput {
  managerId?: string;
  newManager?: AdminUserInput;
  /** Заявка, из которой создан кабинет: станет approved. */
  applicationId?: string;
}

export interface AdminCreateStadiumResponse {
  id: string;
  /** null — менеджер уже был. */
  temporaryPassword: string | null;
}

/** GET /admin/bookings */
export interface AdminBookingsQuery extends ManagerBookingsQuery {
  stadiumId?: string;
}

export interface AdminBooking extends ManagerBooking {
  stadium: { id: string; name: string };
}

/** GET /admin/summary */
export interface AdminSummary {
  newApplications: number;
  pendingStadiums: number;
  approvedStadiums: number;
  /** Ждут ответа по всем стадионам. */
  waitingBookings: number;
  /** Сегодня: ждут или подтверждены. */
  todayBookings: number;
}
