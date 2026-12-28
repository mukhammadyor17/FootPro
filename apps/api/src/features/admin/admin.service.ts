import { Injectable } from '@nestjs/common';
import type { AdminStadium, AdminUser } from '@footpro/shared';
import { FieldsService } from '../fields/fields.service';
import { StadiumStatus } from '../stadiums/entities/stadium-status.enum';
import { StadiumsService } from '../stadiums/stadiums.service';
import { toPublicStadium } from '../stadiums/types/public-stadium.type';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';

/** Чтение для админки. Собирает данные фич через их сервисы; своих сущностей нет. */
@Injectable()
export class AdminService {
  constructor(
    private readonly stadiumsService: StadiumsService,
    private readonly usersService: UsersService,
    private readonly fieldsService: FieldsService,
  ) {}

  async listStadiums(status?: StadiumStatus): Promise<AdminStadium[]> {
    const stadiums = await this.stadiumsService.findForModeration(status);
    const managers = new Map(
      (await this.usersService.findManagers()).map((u) => [u.id, u]),
    );
    const fieldCounts = await this.fieldsService.countByStadiumIds(
      stadiums.map((s) => s.id),
    );

    return stadiums.map((stadium) => {
      const manager = managers.get(stadium.managerId);
      return {
        ...toPublicStadium(stadium),
        status: stadium.status,
        rejectionReason: stadium.rejectionReason,
        fieldsCount: fieldCounts.get(stadium.id) ?? 0,
        manager: {
          id: stadium.managerId,
          email: manager?.email ?? '',
          username: manager?.username ?? '',
          isBlocked: Boolean(manager?.blockedAt),
        },
        createdAt: stadium.createdAt.toISOString(),
      };
    });
  }

  async listUsers(): Promise<AdminUser[]> {
    const users = await this.usersService.findManagers();
    const stadiums = new Map(
      (await this.stadiumsService.findForModeration()).map((s) => [
        s.managerId,
        s,
      ]),
    );
    return users.map((user) => {
      const stadium = stadiums.get(user.id);
      return {
        ...this.toAdminUser(user),
        stadium: stadium
          ? { id: stadium.id, name: stadium.name, status: stadium.status }
          : null,
      };
    });
  }

  async setBlocked(
    userId: string,
    blocked: boolean,
  ): Promise<Omit<AdminUser, 'stadium'>> {
    return this.toAdminUser(
      await this.usersService.setBlocked(userId, blocked),
    );
  }

  private toAdminUser(user: User): Omit<AdminUser, 'stadium'> {
    return {
      id: user.id,
      email: user.email,
      username: user.username,
      blockedAt: user.blockedAt?.toISOString() ?? null,
      createdAt: user.createdAt.toISOString(),
    };
  }
}
