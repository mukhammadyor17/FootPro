import { BookingStatus } from '../entities/booking-status.enum';

/**
 * Публичный статус брони по ссылке /bookings/:id (UUID работает как токен доступа).
 * Дата и время — локальные для стадиона.
 */
export interface PublicBooking {
  id: string;
  status: BookingStatus;
  stadium: {
    id: string;
    name: string;
    address: string;
    phone: string | null;
  };
  field: { id: string; name: string };
  date: string;
  start: string;
  end: string;
  price: number;
  customerName: string;
  customerPhone: string;
  reservedUntil: Date;
  createdAt: Date;
}
