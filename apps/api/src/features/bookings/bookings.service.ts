import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, In, LessThan, MoreThan, Repository } from 'typeorm';
import { FieldsService } from '../fields/fields.service';
import { StadiumsService } from '../stadiums/stadiums.service';
import { Booking } from './entities/booking.entity';
import { BookingStatus } from './entities/booking-status.enum';
import { CreateBookingDto } from './dto/create-booking.dto';
import { buildDaySlots, DaySlot } from './day-slots';
import { Field } from '../fields/entities/field.entity';
import { PublicBooking } from './types/public-booking.type';
import type { Availability } from '@footpro/shared';
import { ManagerBooking } from './types/manager-booking.type';
import { ListBookingsDto } from './dto/list-bookings.dto';

import {
  CLOSE_HOUR,
  OPEN_HOUR,
  SLOT_DURATION_MS,
  STADIUM_UTC_OFFSET,
  addDays,
  stadiumDateTime,
  toStadiumLocal,
} from '../../shared/utils/stadium-time';

const RESERVATION_WINDOW_MS = 60 * 60 * 1000;

export interface ScheduleSlot {
  startTime: string;
  endTime: string;
  available: boolean;
}

@Injectable()
export class BookingsService {
  constructor(
    @InjectRepository(Booking)
    private readonly bookingsRepository: Repository<Booking>,
    private readonly fieldsService: FieldsService,
    private readonly stadiumsService: StadiumsService,
  ) {}

  async create(dto: CreateBookingDto): Promise<Booking> {
    const field = await this.fieldsService.findPublicById(dto.fieldId);
    if (!field) {
      throw new NotFoundException('Field not found');
    }

    const startTime = new Date(dto.startTime);
    const endTime = new Date(startTime.getTime() + SLOT_DURATION_MS);
    const now = new Date();
    this.assertBookableSlot(startTime, now);

    const booking = this.bookingsRepository.create({
      fieldId: field.id,
      customerName: dto.customerName,
      customerPhone: dto.customerPhone,
      startTime,
      endTime,
      status: BookingStatus.RESERVED,
      // Бронь держится час, но не дольше начала самого слота.
      reservedUntil: new Date(
        Math.min(now.getTime() + RESERVATION_WINDOW_MS, startTime.getTime()),
      ),
      price: field.pricePerHour,
    });

    return this.bookingsRepository.save(booking);
  }

  /** Бронь от менеджера: те же правила слота, но сразу confirmed. */
  async createManual(
    managerId: string,
    dto: CreateBookingDto,
    now = new Date(),
  ): Promise<Booking> {
    const fields = await this.fieldsService.findAllForManager(managerId);
    return this.createManualIn(fields, dto, now);
  }

  /** fields — поля, которыми вызывающий вправе распоряжаться. */
  async createManualIn(
    fields: Field[],
    dto: CreateBookingDto,
    now = new Date(),
  ): Promise<Booking> {
    const field = fields.find((f) => f.id === dto.fieldId && f.isActive);
    if (!field) {
      throw new NotFoundException('Field not found');
    }

    const startTime = new Date(dto.startTime);
    this.assertBookableSlot(startTime, now);

    return this.bookingsRepository.save(
      this.bookingsRepository.create({
        fieldId: field.id,
        customerName: dto.customerName,
        customerPhone: dto.customerPhone,
        startTime,
        endTime: new Date(startTime.getTime() + SLOT_DURATION_MS),
        status: BookingStatus.CONFIRMED,
        // Ждать подтверждения нечего, но колонка обязательна.
        reservedUntil: now,
        price: field.pricePerHour,
      }),
    );
  }

  /**
   * Брони стадиона менеджера: за день или все, что ещё не закончились.
   * Ждущие подтверждения — первыми, ближайшие к истечению сверху; остальные по времени игры.
   */
  async listForManager(
    managerId: string,
    query: ListBookingsDto,
    now = new Date(),
  ): Promise<ManagerBooking[]> {
    return this.listForFields(
      await this.fieldsService.findAllForManager(managerId),
      query,
      now,
    );
  }

  async listForFields(
    fields: Field[],
    query: Pick<ListBookingsDto, 'date' | 'status'>,
    now = new Date(),
  ): Promise<ManagerBooking[]> {
    if (!fields.length) {
      return [];
    }
    const fieldNames = new Map(fields.map((f) => [f.id, f.name]));

    const bookings = await this.bookingsRepository.find({
      where: {
        fieldId: In([...fieldNames.keys()]),
        ...(query.date
          ? {
              startTime: LessThan(stadiumDateTime(addDays(query.date, 1))),
              endTime: MoreThan(stadiumDateTime(query.date)),
            }
          : { endTime: MoreThan(now) }),
      },
      order: { startTime: 'ASC' },
    });

    const items = bookings.map((booking): ManagerBooking => {
      const start = toStadiumLocal(booking.startTime);
      return {
        id: booking.id,
        status: this.actualStatus(booking, now),
        field: { id: booking.fieldId, name: fieldNames.get(booking.fieldId)! },
        date: start.date,
        start: start.time,
        end: toStadiumLocal(booking.endTime).time,
        price: booking.price,
        customerName: booking.customerName,
        customerPhone: booking.customerPhone,
        reservedUntil: booking.reservedUntil,
        createdAt: booking.createdAt,
      };
    });

    const wanted: string | undefined = query.status;
    const matching = wanted
      ? items.filter((item) => item.status === wanted)
      : items;
    const waiting: string = BookingStatus.RESERVED;
    const isWaiting = (item: ManagerBooking) => item.status === waiting;
    return [
      ...matching
        .filter(isWaiting)
        .sort((a, b) => a.reservedUntil.getTime() - b.reservedUntil.getTime()),
      ...matching.filter((item) => !isWaiting(item)),
    ];
  }

  async getManagerAvailability(
    managerId: string,
    date: string,
  ): Promise<Availability> {
    return this.getActiveAvailability(
      await this.fieldsService.findAllForManager(managerId),
      date,
    );
  }

  async getActiveAvailability(
    allFields: Field[],
    date: string,
  ): Promise<Availability> {
    const fields = allFields.filter((f) => f.isActive);
    const byField = (await this.getAvailability(fields, [date])).get(date);
    return {
      date,
      fields: fields.map((f) => ({
        fieldId: f.id,
        slots: byField?.get(f.id) ?? [],
      })),
    };
  }

  async getPublicById(id: string, now = new Date()): Promise<PublicBooking> {
    const booking = await this.bookingsRepository.findOneBy({ id });
    const field = booking
      ? await this.fieldsService.findById(booking.fieldId)
      : null;
    const stadium = field
      ? await this.stadiumsService.findById(field.stadiumId)
      : null;
    if (!booking || !field || !stadium) {
      throw new NotFoundException('Booking not found');
    }

    const start = toStadiumLocal(booking.startTime);
    return {
      id: booking.id,
      status: this.actualStatus(booking, now),
      stadium: {
        id: stadium.id,
        name: stadium.name,
        address: stadium.address,
        phone: stadium.phone,
      },
      field: { id: field.id, name: field.name },
      date: start.date,
      start: start.time,
      end: toStadiumLocal(booking.endTime).time,
      price: booking.price,
      customerName: booking.customerName,
      customerPhone: booking.customerPhone,
      reservedUntil: booking.reservedUntil,
      createdAt: booking.createdAt,
    };
  }

  async confirm(
    managerId: string,
    bookingId: string,
    now = new Date(),
  ): Promise<Booking> {
    return this.confirmBooking(
      await this.findOwnBooking(managerId, bookingId),
      now,
    );
  }

  /** Права на бронь проверяет вызывающий. */
  async confirmBooking(booking: Booking, now = new Date()): Promise<Booking> {
    if (booking.status !== BookingStatus.RESERVED) {
      throw new ConflictException('Only reserved bookings can be confirmed');
    }
    // Срок вышел, но cron ещё не снял бронь: для игрока она уже expired.
    if (this.isOverdue(booking, now)) {
      throw new ConflictException('Reservation has expired');
    }

    booking.status = BookingStatus.CONFIRMED;
    return this.bookingsRepository.save(booking);
  }

  async cancel(managerId: string, bookingId: string): Promise<Booking> {
    return this.cancelBooking(await this.findOwnBooking(managerId, bookingId));
  }

  /** Права на бронь проверяет вызывающий. */
  async cancelBooking(booking: Booking): Promise<Booking> {
    if (
      booking.status !== BookingStatus.RESERVED &&
      booking.status !== BookingStatus.CONFIRMED
    ) {
      throw new BadRequestException(
        'Only reserved or confirmed bookings can be cancelled',
      );
    }

    booking.status = BookingStatus.CANCELLED;
    return this.bookingsRepository.save(booking);
  }

  async getById(id: string): Promise<Booking> {
    const booking = await this.bookingsRepository.findOneBy({ id });
    if (!booking) {
      throw new NotFoundException('Booking not found');
    }
    return booking;
  }

  async getSchedule(fieldId: string, date: string): Promise<ScheduleSlot[]> {
    const field = await this.fieldsService.findPublicById(fieldId);
    if (!field) {
      throw new NotFoundException('Field not found');
    }

    const dayStart = new Date(`${date}T00:00:00${STADIUM_UTC_OFFSET}`);
    const dayEnd = new Date(`${date}T23:59:59.999${STADIUM_UTC_OFFSET}`);

    const bookings = await this.bookingsRepository.find({
      where: {
        fieldId,
        status: In([BookingStatus.RESERVED, BookingStatus.CONFIRMED]),
        startTime: Between(dayStart, dayEnd),
      },
    });

    const slots: ScheduleSlot[] = [];
    for (let hour = OPEN_HOUR; hour < CLOSE_HOUR; hour++) {
      const hourStr = String(hour).padStart(2, '0');
      const slotStart = new Date(
        `${date}T${hourStr}:00:00${STADIUM_UTC_OFFSET}`,
      );
      const slotEnd = new Date(slotStart.getTime() + SLOT_DURATION_MS);

      const isBooked = bookings.some(
        (booking) =>
          slotStart.getTime() < booking.endTime.getTime() &&
          slotEnd.getTime() > booking.startTime.getTime(),
      );

      slots.push({
        startTime: slotStart.toISOString(),
        endTime: slotEnd.toISOString(),
        available: !isBooked,
      });
    }

    return slots;
  }

  /**
   * Сетка слотов по нескольким полям и дням — один запрос к БД.
   * Результат: date → fieldId → слоты.
   */
  async getAvailability(
    fields: Pick<Field, 'id' | 'pricePerHour'>[],
    dates: string[],
    now = new Date(),
  ): Promise<Map<string, Map<string, DaySlot[]>>> {
    const result = new Map<string, Map<string, DaySlot[]>>();
    if (!dates.length) {
      return result;
    }

    const sorted = [...dates].sort();
    const bookings = fields.length
      ? await this.bookingsRepository.find({
          where: {
            fieldId: In(fields.map((f) => f.id)),
            status: In([BookingStatus.RESERVED, BookingStatus.CONFIRMED]),
            startTime: LessThan(stadiumDateTime(addDays(sorted.at(-1)!, 1))),
            endTime: MoreThan(stadiumDateTime(sorted[0])),
          },
        })
      : [];

    for (const date of sorted) {
      const byField = new Map<string, DaySlot[]>();
      for (const field of fields) {
        byField.set(
          field.id,
          buildDaySlots(
            date,
            field.pricePerHour,
            bookings.filter((b) => b.fieldId === field.id),
            now,
          ),
        );
      }
      result.set(date, byField);
    }
    return result;
  }

  async expireOverdue(): Promise<void> {
    await this.bookingsRepository.update(
      {
        status: BookingStatus.RESERVED,
        reservedUntil: LessThan(new Date()),
      },
      { status: BookingStatus.EXPIRED },
    );
  }

  /** Cron снимает просрочку раз в минуту; наружу отдаём фактическое состояние сразу. */
  private actualStatus(booking: Booking, now: Date): BookingStatus {
    return this.isOverdue(booking, now)
      ? BookingStatus.EXPIRED
      : booking.status;
  }

  private isOverdue(booking: Booking, now: Date): boolean {
    return (
      booking.status === BookingStatus.RESERVED &&
      booking.reservedUntil.getTime() <= now.getTime()
    );
  }

  private assertBookableSlot(startTime: Date, now: Date): void {
    // Пояс стадиона сдвинут на целые часы, поэтому начало часа в UTC = начало часа локально.
    if (startTime.getTime() % SLOT_DURATION_MS !== 0) {
      throw new BadRequestException(
        'startTime must be at the start of an hour',
      );
    }

    const { hour } = toStadiumLocal(startTime);
    if (hour < OPEN_HOUR || hour >= CLOSE_HOUR) {
      throw new BadRequestException(
        'startTime is outside of stadium working hours',
      );
    }

    if (startTime.getTime() <= now.getTime()) {
      throw new BadRequestException('startTime must be in the future');
    }
  }

  private async findOwnBooking(
    managerId: string,
    bookingId: string,
  ): Promise<Booking> {
    const booking = await this.bookingsRepository.findOneBy({
      id: bookingId,
    });
    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    const field = await this.fieldsService.findById(booking.fieldId);
    const stadium = await this.stadiumsService.findByManagerId(managerId);

    if (!field || !stadium || field.stadiumId !== stadium.id) {
      throw new NotFoundException('Booking not found');
    }

    return booking;
  }
}
