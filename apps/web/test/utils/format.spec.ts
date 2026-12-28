import { describe, expect, it, vi } from 'vitest';
import {
  addDays,
  formatDate,
  formatPhone,
  formatPhoneInput,
  formatPrice,
  isIsoDate,
  isValidKzPhone,
  toApiPhone,
  todayInStadiumTz,
  toStadiumIso,
} from '../../app/utils/format';

describe('цена', () => {
  it('тенге после суммы, без копеек', () => {
    expect(formatPrice(12000).replace(/\s/g, ' ')).toBe('12 000 ₸');
  });
});

describe('даты стадиона (UTC+5)', () => {
  it('форматирует день недели, число и месяц без точек', () => {
    expect(formatDate('2026-08-15')).toBe('сб, 15 авг');
  });

  it('сегодня считается по поясу стадиона, а не по UTC', () => {
    vi.useFakeTimers({ now: new Date('2026-12-31T19:30:00Z') });
    expect(todayInStadiumTz()).toBe('2027-01-01');
    vi.useRealTimers();
  });

  it('прибавляет дни через границу месяца и года', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });

  it('склеивает локальное время с оффсетом для API', () => {
    expect(toStadiumIso('2026-09-26', '18:00')).toBe(
      '2026-09-26T18:00:00+05:00'
    );
  });

  it('проверяет формат даты из query', () => {
    expect(isIsoDate('2026-09-26')).toBe(true);
    expect(isIsoDate('26.09.2026')).toBe(false);
    expect(isIsoDate(undefined)).toBe(false);
  });
});

describe('телефон', () => {
  it.each([
    ['7011', '+7 (701) 1'],
    ['87011234567', '+7 (701) 123-45-67'],
    ['77011234567', '+7 (701) 123-45-67'],
    ['+7 (701) 123-45-67', '+7 (701) 123-45-67'],
    ['', ''],
  ])('маска: %s → %s', (raw, expected) => {
    expect(formatPhoneInput(raw)).toBe(expected);
  });

  it('принимает только мобильные коды Казахстана', () => {
    expect(isValidKzPhone('+7 (701) 123-45-67')).toBe(true);
    expect(isValidKzPhone('+7 (912) 123-45-67')).toBe(false);
    expect(isValidKzPhone('+7 (701) 123')).toBe(false);
  });

  it('отдаёт в API +7XXXXXXXXXX и показывает номер из API', () => {
    expect(toApiPhone('8 701 123 45 67')).toBe('+77011234567');
    expect(formatPhone('77011234567')).toBe('+7 (701) 123-45-67');
  });
});
