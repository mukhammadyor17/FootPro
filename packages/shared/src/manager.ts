import type { BookingStatus } from './bookings.js';
import type {
  District,
  FieldSurface,
  PublicField,
  PublicStadium,
} from './stadiums.js';

// Кабинет менеджера: только свой стадион, вход обязателен.

export type StadiumStatus = 'pending' | 'approved' | 'rejected';

/** GET /stadiums/me */
export interface ManagerStadium extends PublicStadium {
  status: StadiumStatus;
  /** Причина последнего отклонения; стирается при одобрении. */
  rejectionReason: string | null;
}

/** POST /stadiums, PATCH /stadiums/me. null — очистить поле. */
export interface StadiumInput {
  name: string;
  address: string;
  district?: District | null;
  description?: string | null;
  phone?: string | null;
  photoUrl?: string | null;
}

/** GET /fields */
export interface ManagerField extends PublicField {
  isActive: boolean;
}

/** POST /fields, PATCH /fields/:id */
export interface FieldInput {
  name: string;
  surface: FieldSurface;
  capacity: number;
  pricePerHour: number;
  isActive?: boolean;
}

/** GET /bookings. Без date — все, что ещё не закончились. */
export interface ManagerBookingsQuery {
  date?: string;
  status?: BookingStatus;
}

export interface ManagerBooking {
  id: string;
  status: BookingStatus;
  field: { id: string; name: string };
  date: string;
  start: string;
  end: string;
  price: number;
  customerName: string;
  customerPhone: string;
  /** ISO 8601 */
  reservedUntil: string;
  createdAt: string;
}
