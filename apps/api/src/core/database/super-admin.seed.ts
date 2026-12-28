import 'reflect-metadata';
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import * as bcrypt from 'bcrypt';
import { AppModule } from '../../app.module';
import { UsersService } from '../../features/users/users.service';

const SALT_ROUNDS = 10;

async function bootstrap() {
  const email = process.env.SUPER_ADMIN_EMAIL;
  const password = process.env.SUPER_ADMIN_PASSWORD;
  if (!email || !password) {
    throw new Error(
      'SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD must be set to run this seed',
    );
  }

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });

  try {
    const usersService = app.get(UsersService);
    const existing = await usersService.findSystemSuperAdmin();
    if (existing) {
      console.log(`Super admin already exists (id=${existing.id}), skipping.`);
      return;
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const created = await usersService.createSystemSuperAdmin(
      email,
      passwordHash,
    );
    console.log(`Created super admin ${created.email} (id=${created.id}).`);
  } finally {
    await app.close();
  }
}

void bootstrap();
