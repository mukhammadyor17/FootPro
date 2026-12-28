/**
 * Контракт публичного API FootPro (NestJS, репозиторий footpro).
 * Источник правды — бэкенд: features/catalog, features/bookings.
 * Даты — `YYYY-MM-DD`, время — `HH:mm`, локальные для стадиона (Asia/Almaty, UTC+5).
 */

// ── Справочники ─────────────────────────────────────────────────────────

export const DISTRICTS = [
  'al_farabi',
  'abay',
  'enbekshi',
  'karatau',
  'turan',
] as const;
export type District = (typeof DISTRICTS)[number];

export const DISTRICT_LABELS: Record<District, string> = {
  al_farabi: 'Аль-Фарабийский',
  abay: 'Абайский',
  enbekshi: 'Енбекшинский',
  karatau: 'Каратауский',
  turan: 'Туран',
};

export type FieldSurface = 'grass' | 'artificial_turf' | 'indoor';

export const SURFACE_LABELS: Record<FieldSurface, string> = {
  grass: 'натуральный газон',
  artificial_turf: 'искусственный газон',
  indoor: 'крытый манеж',
};

// ── Стадионы ────────────────────────────────────────────────────────────

export interface PublicStadium {
  id: string;
  name: string;
  address: string;
  district: District | null;
  description: string | null;
  /** Цифры `7XXXXXXXXXX` */
  phone: string | null;
  photoUrl: string | null;
}

export interface PublicField {
  id: string;
  name: string;
  surface: FieldSurface;
  /** Вместимость, игроков */
  capacity: number;
  pricePerHour: number;
}

/** GET /stadiums?district= */
export interface StadiumListItem extends PublicStadium {
  /** null — у стадиона нет активных полей */
  priceFrom: number | null;
  fieldsCount: number;
  freeToday: string[];
  nextFree: { date: string; start: string } | null;
}

/** GET /stadiums/:id */
export interface StadiumDetails extends PublicStadium {
  fields: PublicField[];
}

// ── Доступность ─────────────────────────────────────────────────────────

/** `past` и `reserved` считает сервер: клиент время не вычисляет. */
export type SlotStatus = 'free' | 'reserved' | 'busy' | 'past';

export interface Slot {
  start: string;
  end: string;
  status: SlotStatus;
  price: number;
}

/** GET /stadiums/:id/availability?date= — все поля за день одним ответом. */
export interface Availability {
  date: string;
  fields: { fieldId: string; slots: Slot[] }[];
}

// ── Брони ───────────────────────────────────────────────────────────────

/** reserved → confirmed | expired | cancelled (отменяет только менеджер). */
export type BookingStatus = 'reserved' | 'confirmed' | 'expired' | 'cancelled';

/** POST /bookings */
export interface CreateBookingDto {
  fieldId: string;
  customerName: string;
  /** `+7XXXXXXXXXX` */
  customerPhone: string;
  /** ISO 8601 с оффсетом стадиона: `2026-09-26T18:00:00+05:00` */
  startTime: string;
}

/** Ответ POST /bookings (нужен только id). */
export interface CreatedBooking {
  id: string;
  status: BookingStatus;
}

/** GET /bookings/:id — UUID брони работает как токен доступа. */
export interface PublicBooking {
  id: string;
  status: BookingStatus;
  stadium: { id: string; name: string; address: string; phone: string | null };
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
