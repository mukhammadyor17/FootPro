import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { CreateApplicationDto } from './dto/create-application.dto';
import { ApplicationStatus } from './entities/application-status.enum';
import { Application } from './entities/application.entity';

@Injectable()
export class ApplicationsService {
  constructor(
    @InjectRepository(Application)
    private readonly applicationsRepository: Repository<Application>,
  ) {}

  create(dto: CreateApplicationDto): Promise<Application> {
    return this.applicationsRepository.save(
      this.applicationsRepository.create({
        contactName: dto.contactName,
        phone: dto.phone,
        stadiumName: dto.stadiumName,
        district: dto.district ?? null,
        comment: dto.comment || null,
      }),
    );
  }

  /** Свежие сверху. */
  findAll(): Promise<Application[]> {
    return this.applicationsRepository.find({ order: { createdAt: 'DESC' } });
  }

  countNew(): Promise<number> {
    return this.applicationsRepository.countBy({
      status: ApplicationStatus.NEW,
    });
  }

  /** Одним UPDATE: обработать одну заявку дважды нельзя. */
  async process(
    id: string,
    status: ApplicationStatus.APPROVED | ApplicationStatus.REJECTED,
    transaction?: EntityManager,
  ): Promise<void> {
    const repository =
      transaction?.getRepository(Application) ?? this.applicationsRepository;
    const { affected } = await repository.update(
      { id, status: ApplicationStatus.NEW },
      { status, processedAt: new Date() },
    );
    if (affected) {
      return;
    }
    if (await repository.existsBy({ id })) {
      throw new ConflictException('Application is already processed');
    }
    throw new NotFoundException('Application not found');
  }
}
