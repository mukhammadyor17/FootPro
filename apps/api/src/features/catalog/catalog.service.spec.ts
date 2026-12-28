import { NotFoundException } from '@nestjs/common';
import { CatalogService } from './catalog.service';
import { StadiumsService } from '../stadiums/stadiums.service';
import { FieldsService } from '../fields/fields.service';
import { BookingsService } from '../bookings/bookings.service';
import { Stadium } from '../stadiums/entities/stadium.entity';
import { StadiumStatus } from '../stadiums/entities/stadium-status.enum';
import { Field } from '../fields/entities/field.entity';
import { FieldSurface } from '../fields/entities/field-surface.enum';
import { DaySlot, SlotStatus } from '../bookings/day-slots';

const stadium = (id: string): Stadium => ({
  id,
  managerId: `manager-${id}`,
  name: `Arena ${id}`,
  address: 'addr',
  district: null,
  description: null,
  phone: null,
  photoUrl: null,
  status: StadiumStatus.APPROVED,
  approvedById: 'admin',
  approvedAt: new Date(),
  rejectionReason: null,
  createdAt: new Date(),
});

const field = (id: string, stadiumId: string, price: number): Field => ({
  id,
  stadiumId,
  name: id,
  surface: FieldSurface.ARTIFICIAL_TURF,
  capacity: 10,
  pricePerHour: price,
  isActive: true,
  createdAt: new Date(),
});

const slots = (spec: Record<string, SlotStatus>): DaySlot[] =>
  Object.entries(spec).map(([start, status]) => ({
    start,
    end: start,
    status,
    price: 0,
  }));

describe('CatalogService', () => {
  // 2026-09-25 14:00 по Шымкенту
  const now = new Date('2026-09-25T09:00:00.000Z');
  let service: CatalogService;
  let stadiumsService: jest.Mocked<
    Pick<StadiumsService, 'findApproved' | 'findApprovedById'>
  >;
  let fieldsService: jest.Mocked<Pick<FieldsService, 'findActiveByStadiumIds'>>;
  let bookingsService: jest.Mocked<Pick<BookingsService, 'getAvailability'>>;

  beforeEach(() => {
    stadiumsService = { findApproved: jest.fn(), findApprovedById: jest.fn() };
    fieldsService = { findActiveByStadiumIds: jest.fn() };
    bookingsService = { getAvailability: jest.fn() };
    service = new CatalogService(
      stadiumsService as unknown as StadiumsService,
      fieldsService as unknown as FieldsService,
      bookingsService as unknown as BookingsService,
    );
  });

  describe('list', () => {
    it('aggregates price, free hours today and next free slot', async () => {
      stadiumsService.findApproved.mockResolvedValue([
        stadium('a'),
        stadium('b'),
        stadium('c'),
      ]);
      fieldsService.findActiveByStadiumIds.mockResolvedValue([
        field('a1', 'a', 15000),
        field('a2', 'a', 12000),
        field('b1', 'b', 20000),
      ]);
      bookingsService.getAvailability.mockResolvedValue(
        new Map([
          [
            '2026-09-25',
            new Map([
              ['a1', slots({ '18:00': 'free', '19:00': 'busy' })],
              ['a2', slots({ '18:00': 'free', '20:00': 'free' })],
              ['b1', slots({ '18:00': 'reserved', '19:00': 'busy' })],
            ]),
          ],
          ['2026-09-26', new Map([['b1', slots({ '09:00': 'busy' })]])],
          [
            '2026-09-27',
            new Map([['b1', slots({ '10:00': 'free', '11:00': 'free' })]]),
          ],
        ]),
      );

      const [a, b, c] = await service.list(undefined, now);

      expect(bookingsService.getAvailability.mock.calls[0][1]).toEqual([
        '2026-09-25',
        '2026-09-26',
        '2026-09-27',
        '2026-09-28',
        '2026-09-29',
        '2026-09-30',
        '2026-10-01',
        '2026-10-02',
      ]);
      expect(a).toMatchObject({
        priceFrom: 12000,
        fieldsCount: 2,
        freeToday: ['18:00', '20:00'],
        nextFree: null,
      });
      expect(b).toMatchObject({
        priceFrom: 20000,
        freeToday: [],
        nextFree: { date: '2026-09-27', start: '10:00' },
      });
      expect(c).toMatchObject({
        priceFrom: null,
        fieldsCount: 0,
        freeToday: [],
        nextFree: null,
      });
      expect(a).not.toHaveProperty('managerId');
    });
  });

  describe('details / availability', () => {
    it('throws NotFoundException for a stadium that is not approved', async () => {
      stadiumsService.findApprovedById.mockResolvedValue(null);

      await expect(service.details('x')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      await expect(
        service.availability('x', '2026-09-25'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('returns slots for every active field of the day', async () => {
      stadiumsService.findApprovedById.mockResolvedValue(stadium('a'));
      fieldsService.findActiveByStadiumIds.mockResolvedValue([
        field('a1', 'a', 15000),
        field('a2', 'a', 12000),
      ]);
      bookingsService.getAvailability.mockResolvedValue(
        new Map([
          ['2026-09-26', new Map([['a1', slots({ '18:00': 'free' })]])],
        ]),
      );

      const result = await service.availability('a', '2026-09-26');

      expect(result).toEqual({
        date: '2026-09-26',
        fields: [
          { fieldId: 'a1', slots: slots({ '18:00': 'free' }) },
          { fieldId: 'a2', slots: [] },
        ],
      });
    });
  });
});
