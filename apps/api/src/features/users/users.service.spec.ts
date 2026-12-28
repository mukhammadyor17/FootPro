import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { UsersService } from './users.service';
import { User } from './entities/user.entity';
import { UserRole } from '../../shared/enums/user-role.enum';

describe('UsersService', () => {
  let service: UsersService;
  let usersRepository: {
    create: jest.Mock;
    save: jest.Mock;
    findOneBy: jest.Mock;
    remove: jest.Mock;
  };

  const makeUser = (overrides: Partial<User> = {}): User => ({
    id: 'user-1',
    email: 'owner@stadium.uz',
    username: 'owner',
    passwordHash: 'hash',
    role: UserRole.STADIUM_MANAGER,
    blockedAt: null,
    mustChangePassword: false,
    sessionsValidFrom: null,
    isSystem: false,
    createdAt: new Date(),
    ...overrides,
  });

  beforeEach(() => {
    usersRepository = {
      create: jest.fn((data) => data as User),
      save: jest.fn((user) => Promise.resolve(user as User)),
      findOneBy: jest.fn(),
      remove: jest.fn((user) => Promise.resolve(user as User)),
    };

    service = new UsersService(usersRepository as unknown as Repository<User>);
  });

  describe('create', () => {
    it('always creates a stadium_manager, never a super_admin', async () => {
      const result = await service.create('a@b.com', 'hash', 'alice');

      expect(result.role).toBe(UserRole.STADIUM_MANAGER);
      expect(result.isSystem).toBe(false);
    });
  });

  describe('update', () => {
    it('throws ForbiddenException when changing role of a system user', async () => {
      const user = makeUser({ isSystem: true });
      usersRepository.findOneBy.mockResolvedValue(user);

      await expect(
        service.update(user.id, { role: UserRole.SUPER_ADMIN }),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('throws ForbiddenException when changing isSystem of a system user', async () => {
      const user = makeUser({ isSystem: true });
      usersRepository.findOneBy.mockResolvedValue(user);

      await expect(
        service.update(user.id, { isSystem: false }),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('allows non-role field updates for a system user', async () => {
      const user = makeUser({ isSystem: true });
      usersRepository.findOneBy.mockResolvedValue(user);

      const result = await service.update(user.id, { username: 'renamed' });

      expect(result.username).toBe('renamed');
    });

    it('throws NotFoundException when the user does not exist', async () => {
      usersRepository.findOneBy.mockResolvedValue(null);

      await expect(
        service.update('missing', { username: 'x' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('remove', () => {
    it('throws ForbiddenException for a system user', async () => {
      const user = makeUser({ isSystem: true });
      usersRepository.findOneBy.mockResolvedValue(user);

      await expect(service.remove(user.id)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
      expect(usersRepository.remove).not.toHaveBeenCalled();
    });

    it('removes a non-system user', async () => {
      const user = makeUser();
      usersRepository.findOneBy.mockResolvedValue(user);

      await service.remove(user.id);

      expect(usersRepository.remove).toHaveBeenCalledWith(user);
    });
  });
});
