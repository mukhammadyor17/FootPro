import { Booking } from './entities/booking.entity';
import { BookingStatus } from './entities/booking-status.enum';
import {
  SLOT_DURATION_MS,
  daySlotStarts,
  toStadiumLocal,
} from '../../shared/utils/stadium-time';

/**
 * Состояние часового слота для публичной сетки:
 * - free     — можно бронировать
 * - reserved — есть бронь в статусе reserved (ждёт подтверждения)
 * - busy     — есть подтверждённая бронь
 * - past     — слот уже начался; клиент время не вычисляет
 */
export type SlotStatus = 'free' | 'reserved' | 'busy' | 'past';

export interface DaySlot {
  /** Локальное время стадиона, `HH:mm`. */
  start: string;
  end: string;
  status: SlotStatus;
  price: number;
}

type SlotBooking = Pick<Booking, 'startTime' | 'endTime' | 'status'>;

export function buildDaySlots(
  date: string,
  price: number,
  bookings: SlotBooking[],
  now: Date,
): DaySlot[] {
  return daySlotStarts(date).map((slotStart) => {
    const slotEnd = new Date(slotStart.getTime() + SLOT_DURATION_MS);
    const overlapping = bookings.filter(
      (b) =>
        slotStart.getTime() < b.endTime.getTime() &&
        slotEnd.getTime() > b.startTime.getTime(),
    );

    let status: SlotStatus = 'free';
    if (slotStart.getTime() <= now.getTime()) {
      status = 'past';
    } else if (overlapping.some((b) => b.status === BookingStatus.CONFIRMED)) {
      status = 'busy';
    } else if (overlapping.some((b) => b.status === BookingStatus.RESERVED)) {
      status = 'reserved';
    }

    return {
      start: toStadiumLocal(slotStart).time,
      end: toStadiumLocal(slotEnd).time,
      status,
      price,
    };
  });
}
