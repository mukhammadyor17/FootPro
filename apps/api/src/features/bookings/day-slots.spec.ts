import { buildDaySlots } from './day-slots';
import { BookingStatus } from './entities/booking-status.enum';
import { stadiumDateTime } from '../../shared/utils/stadium-time';

const booking = (time: string, status: BookingStatus) => {
  const startTime = stadiumDateTime('2026-09-26', time);
  return {
    startTime,
    endTime: new Date(startTime.getTime() + 60 * 60 * 1000),
    status,
  };
};

describe('buildDaySlots', () => {
  const now = stadiumDateTime('2026-09-26', '10:30');

  const slots = buildDaySlots(
    '2026-09-26',
    15000,
    [
      booking('18:00', BookingStatus.RESERVED),
      booking('19:00', BookingStatus.CONFIRMED),
      booking('09:00', BookingStatus.CONFIRMED),
    ],
    now,
  );
  const at = (start: string) => slots.find((s) => s.start === start)!;

  it('returns 08:00-23:00 in local time with the field price', () => {
    expect(slots).toHaveLength(15);
    expect(slots[0]).toEqual({
      start: '08:00',
      end: '09:00',
      status: 'past',
      price: 15000,
    });
    expect(slots.at(-1)?.end).toBe('23:00');
  });

  it('marks started slots as past even if they were booked', () => {
    expect(at('09:00').status).toBe('past');
    expect(at('10:00').status).toBe('past');
  });

  it('distinguishes reserved and confirmed bookings', () => {
    expect(at('18:00').status).toBe('reserved');
    expect(at('19:00').status).toBe('busy');
  });

  it('leaves the rest free', () => {
    expect(at('11:00').status).toBe('free');
    expect(at('22:00').status).toBe('free');
  });
});
