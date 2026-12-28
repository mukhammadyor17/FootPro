import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';
import { AppModule } from './../src/app.module';
import { setupApp } from './../src/setup-app';
import { UsersService } from './../src/features/users/users.service';

describe('Stadiums (e2e) — moderation', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;

  const managerAEmail = `e2e_manager_a_${Date.now()}@stadium.uz`;
  const managerAUsername = `e2e_manager_a_${Date.now()}`;
  const managerBEmail = `e2e_manager_b_${Date.now()}@stadium.uz`;
  const managerBUsername = `e2e_manager_b_${Date.now()}`;
  const superAdminEmail = `e2e_super_${Date.now()}@stadium.uz`;
  const password = 'secret123';

  let managerAToken: string;
  let managerBToken: string;
  let superAdminToken: string;
  let superAdminId: string;
  let stadiumId: string;

  const register = async (email: string, username: string) => {
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email, password, username });
    const loginResponse = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email, password });
    const { access_token } = loginResponse.body as { access_token: string };
    return access_token;
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    setupApp(app);
    await app.init();

    dataSource = moduleFixture.get(DataSource);

    managerAToken = await register(managerAEmail, managerAUsername);
    managerBToken = await register(managerBEmail, managerBUsername);

    const usersService = moduleFixture.get(UsersService);
    const superAdminPasswordHash = await bcrypt.hash(password, 10);
    // Системный супер-админ — singleton (username захардкожен в createSystemSuperAdmin),
    // так что перед каждым прогоном чистим старого, если он остался с прошлого раза.
    await dataSource.query(
      'ALTER TABLE users DISABLE TRIGGER trg_protect_system_user',
    );
    await dataSource.query('DELETE FROM users WHERE "isSystem" = true');
    await dataSource.query(
      'ALTER TABLE users ENABLE TRIGGER trg_protect_system_user',
    );

    const superAdmin = await usersService.createSystemSuperAdmin(
      superAdminEmail,
      superAdminPasswordHash,
    );
    superAdminId = superAdmin.id;

    const loginResponse = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: superAdminEmail, password });
    ({ access_token: superAdminToken } = loginResponse.body as {
      access_token: string;
    });
  });

  afterAll(async () => {
    await dataSource.query(
      'ALTER TABLE users DISABLE TRIGGER trg_protect_system_user',
    );
    await dataSource.query('DELETE FROM users WHERE id = $1', [superAdminId]);
    await dataSource.query(
      'ALTER TABLE users ENABLE TRIGGER trg_protect_system_user',
    );
    await app.close();
  });

  it('manager A creates a stadium, which starts pending', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/stadiums')
      .set('Authorization', `Bearer ${managerAToken}`)
      .send({ name: 'Moderation Arena', address: 'Test address' });

    expect(response.status).toBe(201);
    const body = response.body as { id: string; status: string };
    expect(body.status).toBe('pending');
    stadiumId = body.id;
  });

  it('does not list the pending stadium publicly', async () => {
    const response = await request(app.getHttpServer()).get('/api/stadiums');
    const body = response.body as Array<{ id: string }>;
    expect(body.find((s) => s.id === stadiumId)).toBeUndefined();
  });

  it('rejects approval attempted by a non-super_admin (403)', async () => {
    const response = await request(app.getHttpServer())
      .patch(`/api/stadiums/${stadiumId}/approve`)
      .set('Authorization', `Bearer ${managerBToken}`);

    expect(response.status).toBe(403);
  });

  it('rejects a second stadium from the same manager (409)', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/stadiums')
      .set('Authorization', `Bearer ${managerAToken}`)
      .send({ name: 'Second Arena', address: 'Another address' });

    expect(response.status).toBe(409);
  });

  it('super_admin approves the stadium', async () => {
    const response = await request(app.getHttpServer())
      .patch(`/api/stadiums/${stadiumId}/approve`)
      .set('Authorization', `Bearer ${superAdminToken}`);

    expect(response.status).toBe(200);
    const body = response.body as { status: string };
    expect(body.status).toBe('approved');
  });

  it('now lists the stadium publicly without moderation fields', async () => {
    const response = await request(app.getHttpServer()).get('/api/stadiums');
    const body = response.body as Array<Record<string, unknown>>;
    const item = body.find((s) => s.id === stadiumId);
    expect(item).toBeDefined();
    expect(item).toMatchObject({ fieldsCount: 0, priceFrom: null });
    expect(item).not.toHaveProperty('managerId');
    expect(item).not.toHaveProperty('approvedById');
    expect(item).not.toHaveProperty('status');
  });

  it('serves the public profile by id', async () => {
    const response = await request(app.getHttpServer()).get(
      `/api/stadiums/${stadiumId}`,
    );
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: stadiumId,
      name: 'Moderation Arena',
      fields: [],
    });
    expect(response.body).not.toHaveProperty('managerId');
  });

  it('keeps GET /stadiums/me routed to the manager endpoint', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/stadiums/me')
      .set('Authorization', `Bearer ${managerAToken}`);
    expect(response.status).toBe(200);
    expect((response.body as { id: string }).id).toBe(stadiumId);
  });

  it('смена адреса не снимает стадион с публикации, смена названия — снимает', async () => {
    const update = (dto: Record<string, string>) =>
      request(app.getHttpServer())
        .patch('/api/stadiums/me')
        .set('Authorization', `Bearer ${managerAToken}`)
        .send(dto);
    const publicStatus = async () =>
      (await request(app.getHttpServer()).get(`/api/stadiums/${stadiumId}`))
        .status;

    expect((await update({ address: 'New address' })).status).toBe(200);
    expect(await publicStatus()).toBe(200);

    const renamed = await update({ name: 'Renamed Arena' });
    expect(renamed.body).toMatchObject({
      status: 'pending',
      approvedById: null,
    });
    expect(await publicStatus()).toBe(404);
  });
});
