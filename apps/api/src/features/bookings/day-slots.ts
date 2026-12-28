import type { Slot as DaySlot, SlotStatus } from '@footpro/shared';
import { Booking } from './entities/booking.entity';
import { BookingStatus } from './entities/booking-status.enum';
import {
  SLOT_DURATION_MS,
  daySlotStarts,
  toStadiumLocal,
} from '../../shared/utils/stadium-time';

export type { DaySlot, SlotStatus };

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
