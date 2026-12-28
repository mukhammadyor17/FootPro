/**
 * Время стадионов. Казахстан с 01.03.2024 живёт в едином поясе UTC+5
 * (Asia/Almaty) без перехода на летнее время, поэтому смещение фиксированное.
 * В БД — timestamptz; локальные `YYYY-MM-DD` / `HH:mm` — только на границе API.
 */
export const STADIUM_UTC_OFFSET = '+05:00';
const STADIUM_OFFSET_MS = 5 * 60 * 60 * 1000;

// MVP: одинаковые часы работы для всех стадионов, слоты по часу.
export const OPEN_HOUR = 8;
export const CLOSE_HOUR = 23;
export const SLOT_DURATION_MS = 60 * 60 * 1000;

const pad = (n: number) => String(n).padStart(2, '0');

/** Локальные дата/время стадиона → момент времени. */
export function stadiumDateTime(date: string, time = '00:00'): Date {
  return new Date(`${date}T${time}:00${STADIUM_UTC_OFFSET}`);
}

/** Момент времени → локальные дата/время стадиона. */
export function toStadiumLocal(moment: Date): {
  date: string;
  time: string;
  hour: number;
} {
  const shifted = new Date(moment.getTime() + STADIUM_OFFSET_MS);
  const hour = shifted.getUTCHours();
  return {
    date: shifted.toISOString().slice(0, 10),
    time: `${pad(hour)}:${pad(shifted.getUTCMinutes())}`,
    hour,
  };
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Начала всех слотов дня: 08:00 … 22:00. */
export function daySlotStarts(date: string): Date[] {
  const starts: Date[] = [];
  for (let hour = OPEN_HOUR; hour < CLOSE_HOUR; hour++) {
    starts.push(stadiumDateTime(date, `${pad(hour)}:00`));
  }
  return starts;
}
