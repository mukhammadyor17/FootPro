import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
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

  findActiveByStadiumId(stadiumId: string): Promise<Field[]> {
    return this.fieldsRepository.findBy({ stadiumId, isActive: true });
  }

  private async getOwnStadiumId(managerId: string): Promise<string> {
    const stadium = await this.stadiumsService.findByManagerId(managerId);
    if (!stadium) {
      throw new NotFoundException('Create a stadium first');
    }
    return stadium.id;
  }

  async findAllForManager(managerId: string): Promise<Field[]> {
    const stadiumId = await this.getOwnStadiumId(managerId);
    return this.fieldsRepository.findBy({ stadiumId });
  }

  async create(managerId: string, dto: CreateFieldDto): Promise<Field> {
    const stadiumId = await this.getOwnStadiumId(managerId);
    const field = this.fieldsRepository.create({ ...dto, stadiumId });
    return this.fieldsRepository.save(field);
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

  async update(
    managerId: string,
    fieldId: string,
    dto: UpdateFieldDto,
  ): Promise<Field> {
    const field = await this.findOwnField(managerId, fieldId);
    Object.assign(field, dto);
    return this.fieldsRepository.save(field);
  }

  async remove(managerId: string, fieldId: string): Promise<void> {
    const field = await this.findOwnField(managerId, fieldId);
    await this.fieldsRepository.remove(field);
  }
}
