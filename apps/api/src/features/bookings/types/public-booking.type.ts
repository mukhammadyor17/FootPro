import type { PublicBooking as PublicBookingContract } from '@footpro/shared';

type DateFields = 'reservedUntil' | 'createdAt';

/**
 * Публичный статус брони по ссылке /bookings/:id (UUID работает как токен доступа).
 * Контракт — в @footpro/shared; здесь моменты времени ещё Date, в JSON они станут ISO-строками.
 */
export type PublicBooking = Omit<PublicBookingContract, DateFields> &
  Record<DateFields, Date>;
