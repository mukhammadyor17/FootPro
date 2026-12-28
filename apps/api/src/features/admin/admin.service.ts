import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import type {
  AdminApplication,
  AdminCreateStadiumResponse,
  AdminStadium,
  AdminSummary,
  AdminUser,
  Availability,
  TemporaryPassword,
} from '@footpro/shared';
import { DataSource } from 'typeorm';
import { toStadiumLocal } from '../../shared/utils/stadium-time';
import { ApplicationsService } from '../applications/applications.service';
import { ApplicationStatus } from '../applications/entities/application-status.enum';
import { generateTemporaryPassword, hashPassword } from '../auth/password';
import { BookingsService } from '../bookings/bookings.service';
import { CreateBookingDto } from '../bookings/dto/create-booking.dto';
import { BookingStatus } from '../bookings/entities/booking-status.enum';
import { Booking } from '../bookings/entities/booking.entity';
import type { ManagerBooking } from '../bookings/types/manager-booking.type';
import { CreateFieldDto } from '../fields/dto/create-field.dto';
import { UpdateFieldDto } from '../fields/dto/update-field.dto';
import { Field } from '../fields/entities/field.entity';
import { UpdateStadiumDto } from '../stadiums/dto/update-stadium.dto';
import { Stadium } from '../stadiums/entities/stadium.entity';
import { AdminCreateStadiumDto } from './dto/admin-create-stadium.dto';
import { AdminUserDto, UpdateAdminUserDto } from './dto/admin-user.dto';
import { ListAdminBookingsDto } from './dto/list-admin-bookings.dto';
import { FieldsService } from '../fields/fields.service';
import { StadiumStatus } from '../stadiums/entities/stadium-status.enum';
import { StadiumsService } from '../stadiums/stadiums.service';
import { toPublicStadium } from '../stadiums/types/public-stadium.type';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';

/** Бронь в админке: Date в JSON станут ISO-строками. */
type AdminBooking = ManagerBooking & { stadium: { id: string; name: string } };

/**
 * Управление от имени супер-админа. Правила живут в сервисах фич, здесь — только
 * сборка данных и действия без проверки владельца. Роль проверяет AdminController.
 */
@Injectable()
export class AdminService {
  constructor(
    private readonly stadiumsService: StadiumsService,
    private readonly usersService: UsersService,
    private readonly fieldsService: FieldsService,
    private readonly bookingsService: BookingsService,
    private readonly applicationsService: ApplicationsService,
    private readonly dataSource: DataSource,
  ) {}

  async listStadiums(status?: StadiumStatus): Promise<AdminStadium[]> {
    return this.toAdminStadiums(
      await this.stadiumsService.findForModeration(status),
    );
  }

  async getStadium(id: string): Promise<AdminStadium> {
    const stadium = await this.stadiumsService.getById(id);
    return (await this.toAdminStadiums([stadium]))[0];
  }

  private async toAdminStadiums(stadiums: Stadium[]): Promise<AdminStadium[]> {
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

  async getSummary(now = new Date()): Promise<AdminSummary> {
    const stadiums = await this.stadiumsService.findForModeration();
    const fields = await this.fieldsService.findAllByStadiumIds(
      stadiums.map((s) => s.id),
    );
    const today = await this.bookingsService.listForFields(
      fields,
      { date: toStadiumLocal(now).date },
      now,
    );
    const waiting = await this.bookingsService.listForFields(
      fields,
      { status: BookingStatus.RESERVED },
      now,
    );
    const countStadiums = (status: StadiumStatus) =>
      stadiums.filter((s) => s.status === status).length;
    return {
      newApplications: await this.applicationsService.countNew(),
      pendingStadiums: countStadiums(StadiumStatus.PENDING),
      approvedStadiums: countStadiums(StadiumStatus.APPROVED),
      waitingBookings: waiting.length,
      todayBookings: today.filter((b) =>
        ['reserved', 'confirmed'].includes(b.status),
      ).length,
    };
  }

  // ── Менеджеры ───────────────────────────────────────────────────────

  async createUser(dto: AdminUserDto): Promise<TemporaryPassword> {
    const temporaryPassword = generateTemporaryPassword();
    await this.usersService.createManager({
      email: dto.email,
      username: dto.username,
      passwordHash: await hashPassword(temporaryPassword),
    });
    return { temporaryPassword };
  }

  async updateUser(
    id: string,
    dto: UpdateAdminUserDto,
  ): Promise<Omit<AdminUser, 'stadium'>> {
    return this.toAdminUser(await this.usersService.updateManager(id, dto));
  }

  async resetPassword(id: string): Promise<TemporaryPassword> {
    const user = await this.usersService.findManagerById(id);
    const temporaryPassword = generateTemporaryPassword();
    await this.usersService.setPassword(
      user,
      await hashPassword(temporaryPassword),
      { temporary: true },
    );
    return { temporaryPassword };
  }

  // ── Стадионы и поля ─────────────────────────────────────────────────

  /** Менеджер, стадион и заявка — одной транзакцией: половины не останется. */
  async createStadium(
    adminId: string,
    { managerId, newManager, applicationId, ...profile }: AdminCreateStadiumDto,
  ): Promise<AdminCreateStadiumResponse> {
    if (Boolean(managerId) === Boolean(newManager)) {
      throw new BadRequestException(
        'Provide either managerId or newManager, not both',
      );
    }
    if (managerId) {
      await this.usersService.findManagerById(managerId);
      if (await this.stadiumsService.findByManagerId(managerId)) {
        throw new ConflictException('Manager already has a stadium');
      }
    }
    const temporaryPassword = newManager ? generateTemporaryPassword() : null;
    const passwordHash = temporaryPassword
      ? await hashPassword(temporaryPassword)
      : '';

    return this.dataSource.transaction(async (transaction) => {
      const ownerId = newManager
        ? (
            await this.usersService.createManager(
              {
                email: newManager.email,
                username: newManager.username,
                passwordHash,
              },
              transaction,
            )
          ).id
        : managerId!;
      const stadium = await this.stadiumsService.createApproved(
        ownerId,
        profile,
        adminId,
        transaction,
      );
      if (applicationId) {
        await this.applicationsService.process(
          applicationId,
          ApplicationStatus.APPROVED,
          transaction,
        );
      }
      return { id: stadium.id, temporaryPassword };
    });
  }

  async updateStadium(
    id: string,
    dto: UpdateStadiumDto,
  ): Promise<AdminStadium> {
    await this.stadiumsService.updateByAdmin(id, dto);
    return this.getStadium(id);
  }

  async listFields(stadiumId: string): Promise<Field[]> {
    await this.stadiumsService.getById(stadiumId);
    return this.fieldsService.findAllByStadiumIds([stadiumId]);
  }

  async createField(stadiumId: string, dto: CreateFieldDto): Promise<Field> {
    await this.stadiumsService.getById(stadiumId);
    return this.fieldsService.createForStadium(stadiumId, dto);
  }

  async updateField(id: string, dto: UpdateFieldDto): Promise<Field> {
    return this.fieldsService.updateField(
      await this.fieldsService.getById(id),
      dto,
    );
  }

  async removeField(id: string): Promise<void> {
    await this.fieldsService.removeField(await this.fieldsService.getById(id));
  }

  async getAvailability(
    stadiumId: string,
    date: string,
  ): Promise<Availability> {
    return this.bookingsService.getActiveAvailability(
      await this.listFields(stadiumId),
      date,
    );
  }

  // ── Брони ───────────────────────────────────────────────────────────

  async listBookings({
    stadiumId,
    ...query
  }: ListAdminBookingsDto): Promise<AdminBooking[]> {
    const stadiums = stadiumId
      ? [await this.stadiumsService.getById(stadiumId)]
      : await this.stadiumsService.findForModeration();
    const fields = await this.fieldsService.findAllByStadiumIds(
      stadiums.map((s) => s.id),
    );
    const stadiumById = new Map(stadiums.map((s) => [s.id, s]));
    const stadiumByField = new Map(
      fields.map((f) => [f.id, stadiumById.get(f.stadiumId)!]),
    );

    const bookings = await this.bookingsService.listForFields(fields, query);
    return bookings.map((booking) => {
      const { id, name } = stadiumByField.get(booking.field.id)!;
      return { ...booking, stadium: { id, name } };
    });
  }

  async createBooking(dto: CreateBookingDto): Promise<Booking> {
    const field = await this.fieldsService.getById(dto.fieldId);
    return this.bookingsService.createManualIn([field], dto);
  }

  async confirmBooking(id: string): Promise<Booking> {
    return this.bookingsService.confirmBooking(
      await this.bookingsService.getById(id),
    );
  }

  async cancelBooking(id: string): Promise<Booking> {
    return this.bookingsService.cancelBooking(
      await this.bookingsService.getById(id),
    );
  }

  // ── Заявки ──────────────────────────────────────────────────────────

  async listApplications(): Promise<AdminApplication[]> {
    const applications = await this.applicationsService.findAll();
    return applications.map((a) => ({
      id: a.id,
      status: a.status,
      contactName: a.contactName,
      phone: a.phone,
      stadiumName: a.stadiumName,
      district: a.district,
      comment: a.comment,
      createdAt: a.createdAt.toISOString(),
      processedAt: a.processedAt?.toISOString() ?? null,
    }));
  }

  rejectApplication(id: string): Promise<void> {
    return this.applicationsService.process(id, ApplicationStatus.REJECTED);
  }
}
