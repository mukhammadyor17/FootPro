import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, IsNull, Not, Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserRole } from '../../shared/enums/user-role.enum';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOneBy({ email });
  }

  findById(id: string): Promise<User | null> {
    return this.usersRepository.findOneBy({ id });
  }

  findSystemSuperAdmin(): Promise<User | null> {
    return this.usersRepository.findOneBy({ isSystem: true });
  }

  create(email: string, passwordHash: string, username: string): Promise<User> {
    const user = this.usersRepository.create({
      email,
      passwordHash,
      username,
      role: UserRole.STADIUM_MANAGER,
      isSystem: false,
    });
    return this.usersRepository.save(user);
  }

  createSystemSuperAdmin(email: string, passwordHash: string): Promise<User> {
    const user = this.usersRepository.create({
      email,
      passwordHash,
      username: 'super_admin',
      role: UserRole.SUPER_ADMIN,
      isSystem: true,
    });
    return this.usersRepository.save(user);
  }

  /** Менеджер от супер-админа: пароль временный. */
  createManager(
    data: Pick<User, 'email' | 'username' | 'passwordHash'>,
    transaction?: EntityManager,
  ): Promise<User> {
    const repository = transaction?.getRepository(User) ?? this.usersRepository;
    return repository.save(
      repository.create({
        ...data,
        role: UserRole.STADIUM_MANAGER,
        isSystem: false,
        mustChangePassword: true,
      }),
    );
  }

  async updateManager(
    id: string,
    data: Partial<Pick<User, 'email' | 'username'>>,
  ): Promise<User> {
    const user = await this.findManagerById(id);
    Object.assign(user, data);
    return this.usersRepository.save(user);
  }

  /** Меняет пароль и завершает все прежние сессии. */
  async setPassword(
    user: User,
    passwordHash: string,
    { temporary }: { temporary: boolean },
  ): Promise<User> {
    user.passwordHash = passwordHash;
    user.mustChangePassword = temporary;
    user.sessionsValidFrom = new Date();
    return this.usersRepository.save(user);
  }

  /** Супер-админа через управление менеджерами не изменить. */
  async findManagerById(id: string): Promise<User> {
    const user = await this.usersRepository.findOneBy({
      id,
      role: UserRole.STADIUM_MANAGER,
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  findManagers(): Promise<User[]> {
    return this.usersRepository.find({
      where: { role: UserRole.STADIUM_MANAGER },
      order: { createdAt: 'DESC' },
    });
  }

  async findBlockedIds(): Promise<string[]> {
    const users = await this.usersRepository.find({
      select: { id: true },
      where: { blockedAt: Not(IsNull()) },
    });
    return users.map((user) => user.id);
  }

  /** Повторная блокировка не меняет дату первой. */
  async setBlocked(id: string, blocked: boolean): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (user.isSystem) {
      throw new ForbiddenException('Cannot block a system user');
    }

    user.blockedAt = blocked ? (user.blockedAt ?? new Date()) : null;
    return this.usersRepository.save(user);
  }

  async update(id: string, dto: UpdateUserDto): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (
      user.isSystem &&
      (dto.role !== undefined || dto.isSystem !== undefined)
    ) {
      throw new ForbiddenException(
        'Cannot change role/isSystem of a system user',
      );
    }

    Object.assign(user, dto);
    return this.usersRepository.save(user);
  }

  async remove(id: string): Promise<void> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.isSystem) {
      throw new ForbiddenException('Cannot remove a system user');
    }

    await this.usersRepository.remove(user);
  }
}
