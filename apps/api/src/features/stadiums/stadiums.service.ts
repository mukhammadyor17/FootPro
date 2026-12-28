import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Not, Repository } from 'typeorm';
import { Stadium } from './entities/stadium.entity';
import { StadiumStatus } from './entities/stadium-status.enum';
import { StadiumDistrict } from './entities/stadium-district.enum';
import { CreateStadiumDto } from './dto/create-stadium.dto';
import { UpdateStadiumDto } from './dto/update-stadium.dto';
import { UsersService } from '../users/users.service';
import { UserRole } from '../../shared/enums/user-role.enum';

@Injectable()
export class StadiumsService {
  constructor(
    @InjectRepository(Stadium)
    private readonly stadiumsRepository: Repository<Stadium>,
    private readonly usersService: UsersService,
  ) {}

  findByManagerId(managerId: string): Promise<Stadium | null> {
    return this.stadiumsRepository.findOneBy({ managerId });
  }

  findById(id: string): Promise<Stadium | null> {
    return this.stadiumsRepository.findOneBy({ id });
  }

  /** Для админки: стадионы всех менеджеров, давно ждущие — первыми. */
  findForModeration(status?: StadiumStatus): Promise<Stadium[]> {
    return this.stadiumsRepository.find({
      where: status ? { status } : {},
      order: { createdAt: 'ASC' },
    });
  }

  /** Опубликованные: одобрены, менеджер не заблокирован. */
  async findApproved(district?: StadiumDistrict): Promise<Stadium[]> {
    const blockedIds = await this.usersService.findBlockedIds();
    return this.stadiumsRepository.find({
      where: {
        status: StadiumStatus.APPROVED,
        ...(district ? { district } : {}),
        ...(blockedIds.length ? { managerId: Not(In(blockedIds)) } : {}),
      },
      order: { name: 'ASC' },
    });
  }

  async findApprovedById(id: string): Promise<Stadium | null> {
    const stadium = await this.stadiumsRepository.findOneBy({
      id,
      status: StadiumStatus.APPROVED,
    });
    if (!stadium) {
      return null;
    }
    const manager = await this.usersService.findById(stadium.managerId);
    return manager && !manager.blockedAt ? stadium : null;
  }

  async findByIdForReview(
    id: string,
    viewer: { id: string; role: UserRole },
  ): Promise<Stadium> {
    const stadium = await this.findById(id);
    if (!stadium) {
      throw new NotFoundException('Stadium not found');
    }

    if (
      stadium.managerId !== viewer.id &&
      viewer.role !== UserRole.SUPER_ADMIN
    ) {
      throw new ForbiddenException('Not your stadium');
    }

    return stadium;
  }

  async createForManager(
    managerId: string,
    dto: CreateStadiumDto,
  ): Promise<Stadium> {
    const existing = await this.findByManagerId(managerId);
    if (existing) {
      throw new ConflictException('Account already has a stadium');
    }

    const stadium = this.stadiumsRepository.create({
      ...dto,
      managerId,
      status: StadiumStatus.PENDING,
    });
    return this.stadiumsRepository.save(stadium);
  }

  /** Стадион от супер-админа публикуется сразу. */
  createApproved(
    managerId: string,
    dto: CreateStadiumDto,
    approvedById: string,
    transaction: EntityManager,
  ): Promise<Stadium> {
    const repository = transaction.getRepository(Stadium);
    return repository.save(
      repository.create({
        ...dto,
        managerId,
        status: StadiumStatus.APPROVED,
        approvedById,
        approvedAt: new Date(),
      }),
    );
  }

  /** Правка супер-админом: статус не меняется даже при смене названия. */
  async updateByAdmin(id: string, dto: UpdateStadiumDto): Promise<Stadium> {
    const stadium = await this.getById(id);
    Object.assign(stadium, dto);
    return this.stadiumsRepository.save(stadium);
  }

  async getById(id: string): Promise<Stadium> {
    const stadium = await this.findById(id);
    if (!stadium) {
      throw new NotFoundException('Stadium not found');
    }
    return stadium;
  }

  async updateForManager(
    managerId: string,
    dto: UpdateStadiumDto,
  ): Promise<Stadium> {
    const stadium = await this.findByManagerId(managerId);
    if (!stadium) {
      throw new NotFoundException('Stadium not found');
    }

    // Супер-админ одобрял стадион под прежним названием — новое проверяется заново.
    const renamed = dto.name !== undefined && dto.name !== stadium.name;
    if (renamed && stadium.status === StadiumStatus.APPROVED) {
      stadium.status = StadiumStatus.PENDING;
      stadium.approvedById = null;
      stadium.approvedAt = null;
    }

    Object.assign(stadium, dto);
    return this.stadiumsRepository.save(stadium);
  }

  async resubmitForManager(managerId: string): Promise<Stadium> {
    const stadium = await this.findByManagerId(managerId);
    if (!stadium) {
      throw new NotFoundException('Stadium not found');
    }
    if (stadium.status !== StadiumStatus.REJECTED) {
      throw new ConflictException('Only rejected stadiums can be resubmitted');
    }

    stadium.status = StadiumStatus.PENDING;
    return this.stadiumsRepository.save(stadium);
  }

  async approve(id: string, approvedById: string): Promise<Stadium> {
    const stadium = await this.findById(id);
    if (!stadium) {
      throw new NotFoundException('Stadium not found');
    }

    stadium.status = StadiumStatus.APPROVED;
    stadium.approvedById = approvedById;
    stadium.approvedAt = new Date();
    stadium.rejectionReason = null;
    return this.stadiumsRepository.save(stadium);
  }

  async reject(id: string, reason: string): Promise<Stadium> {
    const stadium = await this.findById(id);
    if (!stadium) {
      throw new NotFoundException('Stadium not found');
    }

    stadium.status = StadiumStatus.REJECTED;
    stadium.rejectionReason = reason;
    stadium.approvedById = null;
    stadium.approvedAt = null;
    return this.stadiumsRepository.save(stadium);
  }
}
