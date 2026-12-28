/**
 * Форматирование под Казахстан. Часовой пояс единый — Asia/Almaty (UTC+5, без DST).
 * Время приходит с бэка уже локальным: здесь только форматирование, без конвертаций.
 */

export const STADIUM_TZ = 'Asia/Almaty';

const priceFmt = new Intl.NumberFormat('ru-KZ', {
  style: 'currency',
  currency: 'KZT',
  maximumFractionDigits: 0,
});

/** 12000 → «12 000 ₸» */
export function formatPrice(value: number): string {
  return priceFmt.format(value);
}

/** Полдень по поясу стадиона — безопасная точка, чтобы дата не «съехала». */
function dateAtNoon(date: string): Date {
  return new Date(`${date}T12:00:00+05:00`);
}

/** '2026-08-15' → «сб, 15 авг» */
export function formatDate(
  date: string,
  opts: Intl.DateTimeFormatOptions = {}
): string {
  return new Intl.DateTimeFormat('ru-KZ', {
    timeZone: STADIUM_TZ,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...opts,
  })
    .format(dateAtNoon(date))
    .replace(/\.(?=\s|$)/g, ''); // «авг.» → «авг»
}

/** Сегодняшняя дата в поясе стадиона, `YYYY-MM-DD`. */
export function todayInStadiumTz(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: STADIUM_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Локальные дата и время стадиона → ISO с оффсетом для API. */
export function toStadiumIso(date: string, time: string): string {
  return `${date}T${time}:00+05:00`;
}

export function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

// ── Телефон: +7 (7XX) XXX-XX-XX ─────────────────────────────────────────────

const KZ_MOBILE_CODES = new Set([
  '700',
  '701',
  '702',
  '703',
  '704',
  '705',
  '706',
  '707',
  '708',
  '747',
  '771',
  '775',
  '776',
  '777',
  '778',
]);

/** Любой ввод → до 10 цифр абонентского номера (без +7 / 8). */
export function phoneDigits(raw: string): string {
  const s = raw.trim();
  const masked = s.startsWith('+7');
  let d = (masked ? s.slice(2) : s).replace(/\D/g, '');
  // «8» как префикс по привычке; казахстанские мобильные на 8 не начинаются.
  if (d.startsWith('8')) d = d.slice(1);
  // Вставка полного номера: 77011234567 / 87011234567.
  else if (!masked && d.length === 11 && d.startsWith('7')) d = d.slice(1);
  return d.slice(0, 10);
}

/** Маска по мере ввода: «7011» → «+7 (701) 1». */
export function formatPhoneInput(raw: string): string {
  const d = phoneDigits(raw);
  if (!d) return '';
  let out = `+7 (${d.slice(0, 3)}`;
  if (d.length > 3) out += `) ${d.slice(3, 6)}`;
  if (d.length > 6) out += `-${d.slice(6, 8)}`;
  if (d.length > 8) out += `-${d.slice(8, 10)}`;
  return out;
}

export function isValidKzPhone(raw: string): boolean {
  const d = phoneDigits(raw);
  return d.length === 10 && KZ_MOBILE_CODES.has(d.slice(0, 3));
}

/** Для API: «+77011234567». */
export function toApiPhone(raw: string): string {
  return `+7${phoneDigits(raw)}`;
}

/** «77011234567» / «+77011234567» → «+7 (701) 123-45-67» */
export function formatPhone(apiPhone: string): string {
  return formatPhoneInput(apiPhone);
}
