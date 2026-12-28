import { INestApplication } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';
import { UsersService } from './../src/features/users/users.service';

async function deleteSystemUsers(dataSource: DataSource): Promise<void> {
  await dataSource.query(
    'ALTER TABLE users DISABLE TRIGGER trg_protect_system_user',
  );
  await dataSource.query('DELETE FROM users WHERE "isSystem" = true');
  await dataSource.query(
    'ALTER TABLE users ENABLE TRIGGER trg_protect_system_user',
  );
}

/** Супер-админ в системе один: убирает оставшегося и создаёт своего. */
export async function createSuperAdmin(
  app: INestApplication,
  email: string,
  password: string,
): Promise<{ id: string; remove: () => Promise<void> }> {
  const dataSource = app.get(DataSource);
  await deleteSystemUsers(dataSource);
  const { id } = await app
    .get(UsersService)
    .createSystemSuperAdmin(email, await bcrypt.hash(password, 10));
  return { id, remove: () => deleteSystemUsers(dataSource) };
}
