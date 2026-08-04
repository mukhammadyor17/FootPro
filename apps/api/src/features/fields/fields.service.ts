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

  private async getOwnStadiumId(accountId: string): Promise<string> {
    const stadium = await this.stadiumsService.findByAccountId(accountId);
    if (!stadium) {
      throw new NotFoundException('Create a stadium first');
    }
    return stadium.id;
  }

  async findAllForAccount(accountId: string): Promise<Field[]> {
    const stadiumId = await this.getOwnStadiumId(accountId);
    return this.fieldsRepository.findBy({ stadiumId });
  }

  async create(accountId: string, dto: CreateFieldDto): Promise<Field> {
    const stadiumId = await this.getOwnStadiumId(accountId);
    const field = this.fieldsRepository.create({ ...dto, stadiumId });
    return this.fieldsRepository.save(field);
  }

  private async findOwnField(
    accountId: string,
    fieldId: string,
  ): Promise<Field> {
    const stadiumId = await this.getOwnStadiumId(accountId);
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
    accountId: string,
    fieldId: string,
    dto: UpdateFieldDto,
  ): Promise<Field> {
    const field = await this.findOwnField(accountId, fieldId);
    Object.assign(field, dto);
    return this.fieldsRepository.save(field);
  }

  async remove(accountId: string, fieldId: string): Promise<void> {
    const field = await this.findOwnField(accountId, fieldId);
    await this.fieldsRepository.remove(field);
  }
}
