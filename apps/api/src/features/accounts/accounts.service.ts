import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Account } from './entities/account.entity';

@Injectable()
export class AccountsService {
  private readonly accounts: Account[] = [];

  findByEmail(email: string): Promise<Account | undefined> {
    return Promise.resolve(
      this.accounts.find((account) => account.email === email),
    );
  }

  create(email: string, passwordHash: string): Promise<Account> {
    const account: Account = {
      id: randomUUID(),
      email,
      passwordHash,
      createdAt: new Date(),
    };
    this.accounts.push(account);
    return Promise.resolve(account);
  }
}
