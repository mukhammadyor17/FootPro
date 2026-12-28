import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Repository } from 'typeorm';
import { BookingsService } from './bookings.service';
import { Booking } from './entities/booking.entity';
import { BookingStatus } from './entities/booking-status.enum';
import { FieldsService } from '../fields/fields.service';
import { StadiumsService } from '../stadiums/stadiums.service';
import { Field } from '../fields/entities/field.entity';
import { FieldSurface } from '../fields/entities/field-surface.enum';
import { Stadium } from '../stadiums/entities/stadium.entity';
import { StadiumStatus } from '../stadiums/entities/stadium-status.enum';

describe('BookingsService', () => {
  let service: BookingsService;
  let bookingsRepository: {
    create: jest.Mock;
    save: jest.Mock;
    findOneBy: jest.Mock;
    find: jest.Mock;
    update: jest.Mock;
  };
  let fieldsService: jest.Mocked<
    Pick<FieldsService, 'findById' | 'findPublicById'>
  >;
  let stadiumsService: jest.Mocked<
    Pick<StadiumsService, 'findByManagerId' | 'findById'>
  >;

  const field: Field = {
    id: 'field-1',
    stadiumId: 'stadium-1',
    name: 'Field A',
    surface: FieldSurface.GRASS,
    capacity: 10,
    pricePerHour: 150,
    isActive: true,
    createdAt: new Date(),
  };

  const stadium: Stadium = {
    id: 'stadium-1',
    managerId: 'manager-1',
    name: 'Test Arena',
    address: 'Somewhere',
    district: null,
    description: null,
    phone: null,
    photoUrl: null,
    status: StadiumStatus.APPROVED,
    approvedById: null,
    approvedAt: null,
    rejectionReason: null,
    createdAt: new Date(),
  };

  const makeBooking = (overrides: Partial<Booking> = {}): Booking => ({
    id: 'booking-1',
    fieldId: 'field-1',
    customerName: 'Alisher',
    customerPhone: '+998901234567',
    startTime: new Date('2026-09-01T18:00:00.000Z'),
    endTime: new Date('2026-09-01T19:00:00.000Z'),
    status: BookingStatus.RESERVED,
    reservedUntil: new Date(Date.now() + 60 * 60 * 1000),
    price: 150,
    createdAt: new Date(),
    ...overrides,
  });

  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2026-09-25T09:00:00.000Z') });
    bookingsRepository = {
      create: jest.fn((data) => data as Booking),
      save: jest.fn((booking) => Promise.resolve(booking as Booking)),
      findOneBy: jest.fn(),
      find: jest.fn(),
      update: jest.fn(),
    };
    fieldsService = { findById: jest.fn(), findPublicById: jest.fn() };
    stadiumsService = { findByManagerId: jest.fn(), findById: jest.fn() };

    service = new BookingsService(
      bookingsRepository as unknown as Repository<Booking>,
      fieldsService as unknown as FieldsService,
      stadiumsService as unknown as StadiumsService,
    );
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('create', () => {
    it('throws NotFoundException when the field is not publicly bookable', async () => {
      // Нет поля, поле неактивно или стадион не одобрен — findPublicById вернёт null.
      fieldsService.findPublicById.mockResolvedValue(null);

      await expect(
        service.create({
          fieldId: 'missing',
          customerName: 'Alisher',
          customerPhone: '+998901234567',
          startTime: '2026-09-01T18:00:00.000Z',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    const dto = (startTime: string) => ({
      fieldId: field.id,
      customerName: 'Ержан',
      customerPhone: '+77011234567',
      startTime,
    });

    it('computes endTime, reservedUntil and price from the field', async () => {
      fieldsService.findPublicById.mockResolvedValue(field);

      // 18:00 по Шымкенту
      const result = await service.create(dto('2026-10-01T13:00:00.000Z'));

      expect(result.status).toBe(BookingStatus.RESERVED);
      expect(result.price).toBe(field.pricePerHour);
      expect(result.endTime.getTime() - result.startTime.getTime()).toBe(
        60 * 60 * 1000,
      );
      expect(result.reservedUntil.getTime()).toBe(
        new Date('2026-09-25T10:00:00.000Z').getTime(),
      );
    });

    it('caps reservedUntil at the slot start when the slot begins in under an hour', async () => {
      fieldsService.findPublicById.mockResolvedValue(field);
      // сейчас 14:30 локально, слот в 15:00 — держать бронь до 15:30 нельзя
      jest.setSystemTime(new Date('2026-09-25T09:30:00.000Z'));

      const result = await service.create(dto('2026-09-25T10:00:00.000Z'));

      expect(result.reservedUntil.toISOString()).toBe(
        '2026-09-25T10:00:00.000Z',
      );
    });

    it.each([
      ['not at the start of an hour', '2026-10-01T13:30:00.000Z'],
      ['before opening (07:00 local)', '2026-10-01T02:00:00.000Z'],
      ['at closing (23:00 local)', '2026-10-01T18:00:00.000Z'],
      ['in the past', '2026-09-24T13:00:00.000Z'],
      ['already started', '2026-09-25T09:00:00.000Z'],
    ])('rejects a slot %s with BadRequestException', async (_, startTime) => {
      fieldsService.findPublicById.mockResolvedValue(field);

      await expect(service.create(dto(startTime))).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(bookingsRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('getPublicById', () => {
    it('throws NotFoundException for an unknown booking', async () => {
      bookingsRepository.findOneBy.mockResolvedValue(null);

      await expect(service.getPublicById('missing')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('returns local date/time and stadium contacts without internal ids', async () => {
      bookingsRepository.findOneBy.mockResolvedValue(
        makeBooking({
          startTime: new Date('2026-09-26T13:00:00.000Z'),
          endTime: new Date('2026-09-26T14:00:00.000Z'),
        }),
      );
      fieldsService.findById.mockResolvedValue(field);
      stadiumsService.findById.mockResolvedValue({
        ...stadium,
        phone: '77011234567',
      });

      const result = await service.getPublicById('booking-1');

      expect(result).toMatchObject({
        status: BookingStatus.RESERVED,
        stadium: { name: 'Test Arena', phone: '77011234567' },
        field: { name: 'Field A' },
        date: '2026-09-26',
        start: '18:00',
        end: '19:00',
      });
      expect(result.stadium).not.toHaveProperty('managerId');
    });

    it('reports an overdue reservation as expired before the cron runs', async () => {
      bookingsRepository.findOneBy.mockResolvedValue(
        makeBooking({ reservedUntil: new Date(Date.now() - 1000) }),
      );
      fieldsService.findById.mockResolvedValue(field);
      stadiumsService.findById.mockResolvedValue(stadium);

      const result = await service.getPublicById('booking-1');

      expect(result.status).toBe(BookingStatus.EXPIRED);
    });
  });

  describe('confirm', () => {
    it('throws NotFoundException when the booking does not belong to the caller', async () => {
      const booking = makeBooking();
      bookingsRepository.findOneBy.mockResolvedValue(booking);
      fieldsService.findById.mockResolvedValue(field);
      stadiumsService.findByManagerId.mockResolvedValue({
        ...stadium,
        id: 'someone-elses-stadium',
      });

      await expect(
        service.confirm('other-manager', booking.id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('throws ConflictException when the booking is not reserved', async () => {
      const booking = makeBooking({ status: BookingStatus.CANCELLED });
      bookingsRepository.findOneBy.mockResolvedValue(booking);
      fieldsService.findById.mockResolvedValue(field);
      stadiumsService.findByManagerId.mockResolvedValue(stadium);

      await expect(
        service.confirm(stadium.managerId, booking.id),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it.each([
      ['ровно в момент истечения', 0],
      ['после истечения, до запуска cron', 1000],
    ])('не подтверждает бронь %s', async (_, overdueMs) => {
      const booking = makeBooking({
        reservedUntil: new Date(Date.now() - overdueMs),
      });
      bookingsRepository.findOneBy.mockResolvedValue(booking);
      fieldsService.findById.mockResolvedValue(field);
      stadiumsService.findByManagerId.mockResolvedValue(stadium);

      await expect(
        service.confirm(stadium.managerId, booking.id),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(bookingsRepository.save).not.toHaveBeenCalled();
    });

    it('confirms a reserved booking owned by the caller', async () => {
      const booking = makeBooking();
      bookingsRepository.findOneBy.mockResolvedValue(booking);
      fieldsService.findById.mockResolvedValue(field);
      stadiumsService.findByManagerId.mockResolvedValue(stadium);

      const result = await service.confirm(stadium.managerId, booking.id);

      expect(result.status).toBe(BookingStatus.CONFIRMED);
    });
  });

  describe('cancel', () => {
    it('throws BadRequestException when the booking is already expired', async () => {
      const booking = makeBooking({ status: BookingStatus.EXPIRED });
      bookingsRepository.findOneBy.mockResolvedValue(booking);
      fieldsService.findById.mockResolvedValue(field);
      stadiumsService.findByManagerId.mockResolvedValue(stadium);

      await expect(
        service.cancel(stadium.managerId, booking.id),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('cancels a confirmed booking owned by the caller', async () => {
      const booking = makeBooking({ status: BookingStatus.CONFIRMED });
      bookingsRepository.findOneBy.mockResolvedValue(booking);
      fieldsService.findById.mockResolvedValue(field);
      stadiumsService.findByManagerId.mockResolvedValue(stadium);

      const result = await service.cancel(stadium.managerId, booking.id);

      expect(result.status).toBe(BookingStatus.CANCELLED);
    });
  });

  describe('expireOverdue', () => {
    it('flips overdue reserved bookings to expired', async () => {
      await service.expireOverdue();

      expect(bookingsRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({ status: BookingStatus.RESERVED }),
        { status: BookingStatus.EXPIRED },
      );
    });
  });
});
