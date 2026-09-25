import { FieldSurface } from '../../fields/entities/field-surface.enum';
import { PublicStadium } from '../../stadiums/types/public-stadium.type';
import { DaySlot } from '../../bookings/day-slots';

export interface PublicField {
  id: string;
  name: string;
  surface: FieldSurface;
  capacity: number;
  pricePerHour: number;
}

/** Карточка каталога: GET /stadiums */
export interface CatalogStadiumListItem extends PublicStadium {
  /** Минимальная цена за час среди активных полей; null — полей нет. */
  priceFrom: number | null;
  fieldsCount: number;
  /** Свободные начала часов сегодня (любое поле), `HH:mm`, по возрастанию. */
  freeToday: string[];
  /** Ближайший свободный слот в пределах недели, если сегодня всё занято. */
  nextFree: { date: string; start: string } | null;
}

/** GET /stadiums/:id */
export interface CatalogStadiumDetails extends PublicStadium {
  fields: PublicField[];
}

/** GET /stadiums/:id/availability?date= — все поля за день одним ответом. */
export interface StadiumAvailability {
  date: string;
  fields: { fieldId: string; slots: DaySlot[] }[];
}
