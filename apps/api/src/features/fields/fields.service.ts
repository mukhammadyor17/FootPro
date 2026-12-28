import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { StadiumsService } from '../stadiums/stadiums.service';
import { Field } from './entities/field.entity';
import { CreateFieldDto } from './dto/create-field.dto';
import { UpdateFieldDto } from './dto/update-field.dto';

@Injectable()
export class FieldsService {
  constructor(
    @InjectRepository(Field)
    private readonly fieldsRepository: Repository<Field>,
    private readonly stadiumsService: StadiumsService,
  ) {}

  findById(fieldId: string): Promise<Field | null> {
    return this.fieldsRepository.findOneBy({ id: fieldId });
  }

  /** Публичный список полей — только у одобренного стадиона. */
  async findActiveByStadiumId(stadiumId: string): Promise<Field[]> {
    const stadium = await this.stadiumsService.findApprovedById(stadiumId);
    if (!stadium) {
      throw new NotFoundException('Stadium not found');
    }
    return this.fieldsRepository.findBy({ stadiumId, isActive: true });
  }

  /**
   * Активные поля нескольких стадионов одним запросом.
   * Одобренность стадионов проверяет вызывающий (каталог получает их из findApproved).
   */
  findActiveByStadiumIds(stadiumIds: string[]): Promise<Field[]> {
    if (!stadiumIds.length) {
      return Promise.resolve([]);
    }
    return this.fieldsRepository.find({
      where: { stadiumId: In(stadiumIds), isActive: true },
      order: { createdAt: 'ASC' },
    });
  }

  /** Сколько полей у каждого стадиона, включая выключенные. */
  async countByStadiumIds(stadiumIds: string[]): Promise<Map<string, number>> {
    const counts = new Map<string, number>();
    if (!stadiumIds.length) {
      return counts;
    }
    const fields = await this.fieldsRepository.find({
      select: { id: true, stadiumId: true },
      where: { stadiumId: In(stadiumIds) },
    });
    for (const { stadiumId } of fields) {
      counts.set(stadiumId, (counts.get(stadiumId) ?? 0) + 1);
    }
    return counts;
  }

  /**
   * Поле, доступное публично: активное и принадлежит одобренному стадиону.
   * Для стадионов на модерации/отклонённых возвращает null.
   */
  async findPublicById(fieldId: string): Promise<Field | null> {
    const field = await this.fieldsRepository.findOneBy({
      id: fieldId,
      isActive: true,
    });
    if (!field) {
      return null;
    }
    const stadium = await this.stadiumsService.findApprovedById(
      field.stadiumId,
    );
    return stadium ? field : null;
  }

  private async getOwnStadiumId(managerId: string): Promise<string> {
    const stadium = await this.stadiumsService.findByManagerId(managerId);
    if (!stadium) {
      throw new NotFoundException('Create a stadium first');
    }
    return stadium.id;
  }

  async findAllForManager(managerId: string): Promise<Field[]> {
    return this.findAllByStadiumIds([await this.getOwnStadiumId(managerId)]);
  }

  /** Все поля, включая выключенные. */
  findAllByStadiumIds(stadiumIds: string[]): Promise<Field[]> {
    if (!stadiumIds.length) {
      return Promise.resolve([]);
    }
    return this.fieldsRepository.find({
      where: { stadiumId: In(stadiumIds) },
      order: { createdAt: 'ASC' },
    });
  }

  async create(managerId: string, dto: CreateFieldDto): Promise<Field> {
    return this.createForStadium(await this.getOwnStadiumId(managerId), dto);
  }

  createForStadium(stadiumId: string, dto: CreateFieldDto): Promise<Field> {
    return this.fieldsRepository.save(
      this.fieldsRepository.create({ ...dto, stadiumId }),
    );
  }

  private async findOwnField(
    managerId: string,
    fieldId: string,
  ): Promise<Field> {
    const stadiumId = await this.getOwnStadiumId(managerId);
    const field = await this.fieldsRepository.findOneBy({
      id: fieldId,
      stadiumId,
    });
    if (!field) {
      throw new NotFoundException('Field not found');
    }
    return field;
  }

  async getById(fieldId: string): Promise<Field> {
    const field = await this.findById(fieldId);
    if (!field) {
      throw new NotFoundException('Field not found');
    }
    return field;
  }

  async update(
    managerId: string,
    fieldId: string,
    dto: UpdateFieldDto,
  ): Promise<Field> {
    return this.updateField(await this.findOwnField(managerId, fieldId), dto);
  }

  async remove(managerId: string, fieldId: string): Promise<void> {
    await this.removeField(await this.findOwnField(managerId, fieldId));
  }

  updateField(field: Field, dto: UpdateFieldDto): Promise<Field> {
    Object.assign(field, dto);
    return this.fieldsRepository.save(field);
  }

  /** Поле с бронями база удалить не даст (FK RESTRICT) → 409; его можно выключить. */
  async removeField(field: Field): Promise<void> {
    await this.fieldsRepository.remove(field);
  }
}
