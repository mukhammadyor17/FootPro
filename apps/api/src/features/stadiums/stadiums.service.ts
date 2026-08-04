import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Stadium } from './entities/stadium.entity';
import { CreateStadiumDto } from './dto/create-stadium.dto';
import { UpdateStadiumDto } from './dto/update-stadium.dto';

@Injectable()
export class StadiumsService {
  constructor(
    @InjectRepository(Stadium)
    private readonly stadiumsRepository: Repository<Stadium>,
  ) {}

  findByAccountId(accountId: string): Promise<Stadium | null> {
    return this.stadiumsRepository.findOneBy({ accountId });
  }

  findById(id: string): Promise<Stadium | null> {
    return this.stadiumsRepository.findOneBy({ id });
  }

  async createForAccount(
    accountId: string,
    dto: CreateStadiumDto,
  ): Promise<Stadium> {
    const existing = await this.findByAccountId(accountId);
    if (existing) {
      throw new ConflictException('Account already has a stadium');
    }

    const stadium = this.stadiumsRepository.create({ ...dto, accountId });
    return this.stadiumsRepository.save(stadium);
  }

  async updateForAccount(
    accountId: string,
    dto: UpdateStadiumDto,
  ): Promise<Stadium> {
    const stadium = await this.findByAccountId(accountId);
    if (!stadium) {
      throw new NotFoundException('Stadium not found');
    }

    Object.assign(stadium, dto);
    return this.stadiumsRepository.save(stadium);
  }
}
