import type {
  BookingStatus as BookingStatusContract,
  CreatedBooking,
  District,
  FieldSurface as FieldSurfaceContract,
} from '@footpro/shared';
import type { Booking } from '../features/bookings/entities/booking.entity';
import type { BookingStatus } from '../features/bookings/entities/booking-status.enum';
import type { FieldSurface } from '../features/fields/entities/field-surface.enum';
import type { StadiumDistrict } from '../features/stadiums/entities/stadium-district.enum';

/**
 * Проверка на этапе компиляции: enum-ы бэка (нужны TypeORM и class-validator во время
 * выполнения) совпадают с типами @footpro/shared. Добавил значение только с одной
 * стороны — `pnpm typecheck` упадёт здесь.
 */
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type Assert<T extends true> = T;

export type ContractChecks = [
  Assert<Same<`${BookingStatus}`, BookingStatusContract>>,
  Assert<Same<`${FieldSurface}`, FieldSurfaceContract>>,
  Assert<Same<`${StadiumDistrict}`, District>>,
  Assert<
    Pick<Booking, keyof CreatedBooking> extends CreatedBooking ? true : false
  >,
];
