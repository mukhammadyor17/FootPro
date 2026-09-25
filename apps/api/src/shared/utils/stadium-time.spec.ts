import {
  addDays,
  daySlotStarts,
  stadiumDateTime,
  toStadiumLocal,
} from './stadium-time';

describe('stadium-time', () => {
  it('converts local stadium time to UTC and back', () => {
    const moment = stadiumDateTime('2026-09-26', '18:00');
    expect(moment.toISOString()).toBe('2026-09-26T13:00:00.000Z');
    expect(toStadiumLocal(moment)).toEqual({
      date: '2026-09-26',
      time: '18:00',
      hour: 18,
    });
  });

  it('rolls the local date over after 19:00 UTC', () => {
    expect(toStadiumLocal(new Date('2026-09-26T19:30:00.000Z'))).toEqual({
      date: '2026-09-27',
      time: '00:30',
      hour: 0,
    });
  });

  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('lists hourly slots from 08:00 to 22:00', () => {
    const starts = daySlotStarts('2026-09-26').map(
      (d) => toStadiumLocal(d).time,
    );
    expect(starts[0]).toBe('08:00');
    expect(starts.at(-1)).toBe('22:00');
    expect(starts).toHaveLength(15);
  });
});
