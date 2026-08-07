import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Account } from './entities/account.entity';

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(Account)
    private readonly accountsRepository: Repository<Account>,
  ) {}

  findByEmail(email: string): Promise<Account | null> {
    return this.accountsRepository.findOneBy({ email });
  }

  create(email: string, passwordHash: string): Promise<Account> {
    const account = this.accountsRepository.create({ email, passwordHash });
    return this.accountsRepository.save(account);
  }
}
