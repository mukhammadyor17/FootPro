import type {
  ApplicationStatus as ApplicationStatusContract,
  BookingStatus as BookingStatusContract,
  CreatedBooking,
  District,
  FieldSurface as FieldSurfaceContract,
  ManagerField,
  ManagerStadium,
  StadiumStatus as StadiumStatusContract,
  UserRole as UserRoleContract,
} from '@footpro/shared';
import type { ApplicationStatus } from '../features/applications/entities/application-status.enum';
import type { Booking } from '../features/bookings/entities/booking.entity';
import type { BookingStatus } from '../features/bookings/entities/booking-status.enum';
import type { Field } from '../features/fields/entities/field.entity';
import type { FieldSurface } from '../features/fields/entities/field-surface.enum';
import type { Stadium } from '../features/stadiums/entities/stadium.entity';
import type { StadiumStatus } from '../features/stadiums/entities/stadium-status.enum';
import type { UserRole } from './enums/user-role.enum';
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
  Assert<Same<`${StadiumStatus}`, StadiumStatusContract>>,
  Assert<Same<`${UserRole}`, UserRoleContract>>,
  Assert<Same<`${ApplicationStatus}`, ApplicationStatusContract>>,
  Assert<Stadium extends ManagerStadium ? true : false>,
  Assert<Field extends ManagerField ? true : false>,
  Assert<
    Pick<Booking, keyof CreatedBooking> extends CreatedBooking ? true : false
  >,
];
