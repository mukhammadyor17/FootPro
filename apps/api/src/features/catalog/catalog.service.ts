import { Injectable, NotFoundException } from '@nestjs/common';
import { StadiumsService } from '../stadiums/stadiums.service';
import { FieldsService } from '../fields/fields.service';
import { BookingsService } from '../bookings/bookings.service';
import { Field } from '../fields/entities/field.entity';
import { StadiumDistrict } from '../stadiums/entities/stadium-district.enum';
import { toPublicStadium } from '../stadiums/types/public-stadium.type';
import { addDays, toStadiumLocal } from '../../shared/utils/stadium-time';
import {
  CatalogStadiumDetails,
  CatalogStadiumListItem,
  PublicField,
  StadiumAvailability,
} from './types/catalog.types';

/** Сколько дней вперёд искать ближайший свободный слот для карточки. */
const NEXT_FREE_LOOKAHEAD_DAYS = 7;

const toPublicField = (field: Field): PublicField => ({
  id: field.id,
  name: field.name,
  surface: field.surface,
  capacity: field.capacity,
  pricePerHour: field.pricePerHour,
});

/**
 * Публичное чтение для маркетплейса. Собирает данные трёх фич
 * только через их сервисы; своих сущностей нет.
 */
@Injectable()
export class CatalogService {
  constructor(
    private readonly stadiumsService: StadiumsService,
    private readonly fieldsService: FieldsService,
    private readonly bookingsService: BookingsService,
  ) {}

  async list(
    district?: StadiumDistrict,
    now = new Date(),
  ): Promise<CatalogStadiumListItem[]> {
    const stadiums = await this.stadiumsService.findApproved(district);
    const fields = await this.fieldsService.findActiveByStadiumIds(
      stadiums.map((s) => s.id),
    );

    const today = toStadiumLocal(now).date;
    const dates = Array.from({ length: NEXT_FREE_LOOKAHEAD_DAYS + 1 }, (_, i) =>
      addDays(today, i),
    );
    const availability = await this.bookingsService.getAvailability(
      fields,
      dates,
      now,
    );

    return stadiums.map((stadium) => {
      const own = fields.filter((f) => f.stadiumId === stadium.id);
      const freeOn = (date: string) => {
        const byField = availability.get(date);
        const starts = new Set<string>();
        for (const field of own) {
          for (const slot of byField?.get(field.id) ?? []) {
            if (slot.status === 'free') starts.add(slot.start);
          }
        }
        return [...starts].sort();
      };

      const freeToday = freeOn(today);
      let nextFree: CatalogStadiumListItem['nextFree'] = null;
      if (!freeToday.length) {
        for (const date of dates.slice(1)) {
          const first = freeOn(date)[0];
          if (first) {
            nextFree = { date, start: first };
            break;
          }
        }
      }

      return {
        ...toPublicStadium(stadium),
        priceFrom: own.length
          ? Math.min(...own.map((f) => f.pricePerHour))
          : null,
        fieldsCount: own.length,
        freeToday,
        nextFree,
      };
    });
  }

  async details(id: string): Promise<CatalogStadiumDetails> {
    const stadium = await this.stadiumsService.findApprovedById(id);
    if (!stadium) {
      throw new NotFoundException('Stadium not found');
    }
    const fields = await this.fieldsService.findActiveByStadiumIds([id]);
    return { ...toPublicStadium(stadium), fields: fields.map(toPublicField) };
  }

  async availability(id: string, date: string): Promise<StadiumAvailability> {
    const stadium = await this.stadiumsService.findApprovedById(id);
    if (!stadium) {
      throw new NotFoundException('Stadium not found');
    }
    const fields = await this.fieldsService.findActiveByStadiumIds([id]);
    const byField = (
      await this.bookingsService.getAvailability(fields, [date])
    ).get(date);

    return {
      date,
      fields: fields.map((f) => ({
        fieldId: f.id,
        slots: byField?.get(f.id) ?? [],
      })),
    };
  }
}
