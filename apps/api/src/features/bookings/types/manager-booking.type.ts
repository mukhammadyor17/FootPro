import type { ManagerBooking as ManagerBookingContract } from '@footpro/shared';

type DateFields = 'reservedUntil' | 'createdAt';

/** Бронь в кабинете. Контракт — в @footpro/shared; Date в JSON станут ISO-строками. */
export type ManagerBooking = Omit<ManagerBookingContract, DateFields> &
  Record<DateFields, Date>;
