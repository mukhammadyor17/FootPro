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
