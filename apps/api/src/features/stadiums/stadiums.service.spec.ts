import { ConflictException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { StadiumsService } from './stadiums.service';
import { UsersService } from '../users/users.service';
import { Stadium } from './entities/stadium.entity';
import { StadiumStatus } from './entities/stadium-status.enum';

describe('StadiumsService.updateForManager', () => {
  let service: StadiumsService;
  let repository: { findOneBy: jest.Mock; save: jest.Mock };

  const makeStadium = (overrides: Partial<Stadium> = {}): Stadium => ({
    id: 'stadium-1',
    managerId: 'manager-1',
    name: 'Арена',
    address: 'ул. 1',
    district: null,
    description: null,
    phone: null,
    photoUrl: null,
    status: StadiumStatus.APPROVED,
    approvedById: 'admin-1',
    approvedAt: new Date('2026-12-01T00:00:00Z'),
    rejectionReason: null,
    createdAt: new Date('2026-11-01T00:00:00Z'),
    ...overrides,
  });

  beforeEach(() => {
    repository = {
      findOneBy: jest.fn(),
      save: jest.fn((stadium: Stadium) => Promise.resolve(stadium)),
    };
    service = new StadiumsService(
      repository as unknown as Repository<Stadium>,
      {} as UsersService,
    );
  });

  it('смена названия одобренного стадиона возвращает его на модерацию', async () => {
    repository.findOneBy.mockResolvedValue(makeStadium());

    const result = await service.updateForManager('manager-1', {
      name: 'Новая арена',
    });

    expect(result).toMatchObject({
      name: 'Новая арена',
      status: StadiumStatus.PENDING,
      approvedById: null,
      approvedAt: null,
    });
  });

  it.each([
    ['адрес, телефон и описание', { address: 'ул. 2', phone: '77011234567' }],
    ['то же самое название', { name: 'Арена', description: 'Парковка' }],
  ])('не трогает модерацию, если меняется %s', async (_, dto) => {
    repository.findOneBy.mockResolvedValue(makeStadium());

    const result = await service.updateForManager('manager-1', dto);

    expect(result).toMatchObject({
      ...dto,
      status: StadiumStatus.APPROVED,
      approvedById: 'admin-1',
    });
  });

  it('отклонённый стадион при смене названия остаётся отклонённым', async () => {
    repository.findOneBy.mockResolvedValue(
      makeStadium({ status: StadiumStatus.REJECTED }),
    );

    const result = await service.updateForManager('manager-1', {
      name: 'Новая арена',
    });

    expect(result.status).toBe(StadiumStatus.REJECTED);
  });

  it('404, если у менеджера нет стадиона', async () => {
    repository.findOneBy.mockResolvedValue(null);

    await expect(
      service.updateForManager('manager-1', { name: 'Арена' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('StadiumsService.resubmitForManager', () => {
  const resubmit = (status: StadiumStatus) => {
    const repository = {
      findOneBy: jest.fn().mockResolvedValue({ id: 'stadium-1', status }),
      save: jest.fn((stadium: Stadium) => Promise.resolve(stadium)),
    };
    return new StadiumsService(
      repository as unknown as Repository<Stadium>,
      {} as UsersService,
    ).resubmitForManager('manager-1');
  };

  it('возвращает отклонённый стадион на модерацию', async () => {
    expect((await resubmit(StadiumStatus.REJECTED)).status).toBe(
      StadiumStatus.PENDING,
    );
  });

  it.each([StadiumStatus.PENDING, StadiumStatus.APPROVED])(
    '409 для статуса %s',
    async (status) => {
      await expect(resubmit(status)).rejects.toBeInstanceOf(ConflictException);
    },
  );
});
