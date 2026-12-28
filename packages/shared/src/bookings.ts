// ── Доступность ─────────────────────────────────────────────────────────

/**
 * Состояние часового слота, считает сервер — клиент время не вычисляет:
 * - free     — можно бронировать
 * - reserved — есть бронь в статусе reserved (ждёт подтверждения)
 * - busy     — есть подтверждённая бронь
 * - past     — слот уже начался
 */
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
