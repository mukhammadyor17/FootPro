import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, In, LessThan, Repository } from 'typeorm';
import { FieldsService } from '../fields/fields.service';
import { StadiumsService } from '../stadiums/stadiums.service';
import { Booking } from './entities/booking.entity';
import { BookingStatus } from './entities/booking-status.enum';
import { CreateBookingDto } from './dto/create-booking.dto';

const RESERVATION_WINDOW_MS = 60 * 60 * 1000;
const SLOT_DURATION_MS = 60 * 60 * 1000;

// MVP: фиксированные часы работы для всех стадионов, часовой пояс Ташкента (UTC+5, без DST)
const STADIUM_UTC_OFFSET = '+05:00';
const OPEN_HOUR = 8;
const CLOSE_HOUR = 23;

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
    const field = await this.fieldsService.findById(dto.fieldId);
    if (!field || !field.isActive) {
      throw new NotFoundException('Field not found');
    }

    const startTime = new Date(dto.startTime);
    const endTime = new Date(startTime.getTime() + SLOT_DURATION_MS);
    const now = new Date();

    const booking = this.bookingsRepository.create({
      fieldId: field.id,
      customerName: dto.customerName,
      customerPhone: dto.customerPhone,
      startTime,
      endTime,
      status: BookingStatus.RESERVED,
      reservedUntil: new Date(now.getTime() + RESERVATION_WINDOW_MS),
      price: field.pricePerHour,
    });

    return this.bookingsRepository.save(booking);
  }

  async confirm(accountId: string, bookingId: string): Promise<Booking> {
    const booking = await this.findOwnBooking(accountId, bookingId);

    if (booking.status !== BookingStatus.RESERVED) {
      throw new ConflictException('Only reserved bookings can be confirmed');
    }

    booking.status = BookingStatus.CONFIRMED;
    return this.bookingsRepository.save(booking);
  }

  async cancel(accountId: string, bookingId: string): Promise<Booking> {
    const booking = await this.findOwnBooking(accountId, bookingId);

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

  async getSchedule(fieldId: string, date: string): Promise<ScheduleSlot[]> {
    const field = await this.fieldsService.findById(fieldId);
    if (!field || !field.isActive) {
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

  async expireOverdue(): Promise<void> {
    await this.bookingsRepository.update(
      {
        status: BookingStatus.RESERVED,
        reservedUntil: LessThan(new Date()),
      },
      { status: BookingStatus.EXPIRED },
    );
  }

  private async findOwnBooking(
    accountId: string,
    bookingId: string,
  ): Promise<Booking> {
    const booking = await this.bookingsRepository.findOneBy({
      id: bookingId,
    });
    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    const field = await this.fieldsService.findById(booking.fieldId);
    const stadium = await this.stadiumsService.findByAccountId(accountId);

    if (!field || !stadium || field.stadiumId !== stadium.id) {
      throw new NotFoundException('Booking not found');
    }

    return booking;
  }
}
