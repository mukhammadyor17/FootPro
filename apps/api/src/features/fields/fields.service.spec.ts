import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { FieldsService } from './fields.service';
import { Field } from './entities/field.entity';
import { FieldSurface } from './entities/field-surface.enum';
import { StadiumsService } from '../stadiums/stadiums.service';
import { Stadium } from '../stadiums/entities/stadium.entity';
import { StadiumStatus } from '../stadiums/entities/stadium-status.enum';

describe('FieldsService (public access)', () => {
  let service: FieldsService;
  let fieldsRepository: { findBy: jest.Mock; findOneBy: jest.Mock };
  let stadiumsService: jest.Mocked<Pick<StadiumsService, 'findApprovedById'>>;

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

  const approvedStadium = {
    id: 'stadium-1',
    status: StadiumStatus.APPROVED,
  } as Stadium;

  beforeEach(() => {
    fieldsRepository = { findBy: jest.fn(), findOneBy: jest.fn() };
    stadiumsService = { findApprovedById: jest.fn() };
    service = new FieldsService(
      fieldsRepository as unknown as Repository<Field>,
      stadiumsService as unknown as StadiumsService,
    );
  });

  describe('findActiveByStadiumId', () => {
    it('throws NotFoundException for a stadium that is not approved', async () => {
      stadiumsService.findApprovedById.mockResolvedValue(null);

      await expect(
        service.findActiveByStadiumId('stadium-1'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(fieldsRepository.findBy).not.toHaveBeenCalled();
    });

    it('returns active fields of an approved stadium', async () => {
      stadiumsService.findApprovedById.mockResolvedValue(approvedStadium);
      fieldsRepository.findBy.mockResolvedValue([field]);

      await expect(service.findActiveByStadiumId('stadium-1')).resolves.toEqual(
        [field],
      );
      expect(fieldsRepository.findBy).toHaveBeenCalledWith({
        stadiumId: 'stadium-1',
        isActive: true,
      });
    });
  });

  describe('findPublicById', () => {
    it('returns null when the field is missing or inactive', async () => {
      fieldsRepository.findOneBy.mockResolvedValue(null);

      await expect(service.findPublicById('field-1')).resolves.toBeNull();
    });

    it('returns null when the stadium is not approved', async () => {
      fieldsRepository.findOneBy.mockResolvedValue(field);
      stadiumsService.findApprovedById.mockResolvedValue(null);

      await expect(service.findPublicById('field-1')).resolves.toBeNull();
    });

    it('returns the field of an approved stadium', async () => {
      fieldsRepository.findOneBy.mockResolvedValue(field);
      stadiumsService.findApprovedById.mockResolvedValue(approvedStadium);

      await expect(service.findPublicById('field-1')).resolves.toBe(field);
    });
  });
});
