import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import type { AdminStadium, AdminUser, StadiumListItem } from '@footpro/shared';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from './../src/app.module';
import { UsersService } from './../src/features/users/users.service';
import { setupApp } from './../src/setup-app';
import { addDays, toStadiumLocal } from './../src/shared/utils/stadium-time';

describe('Админка (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let admin: string;
  let adminId: string;
  let manager: string;
  let stadiumId: string;
  let fieldId: string;
  let bookingId: string;

  const stamp = Date.now();
  const password = 'secret123';
  const managerEmail = `moderated_${stamp}@stadium.kz`;
  const adminEmail = `admin_${stamp}@stadium.kz`;
  const date = addDays(toStadiumLocal(new Date()).date, 50);

  const http = () => request(app.getHttpServer());
  const login = (email: string) =>
    http().post('/api/auth/login').send({ email, password });
  const cookieOf = async (email: string) =>
    (await login(email).expect(200)).headers['set-cookie'][0];
  const patch = (url: string, cookie: string, body?: object) =>
    http().patch(url).set('Cookie', cookie).send(body);
  const dropAdmins = async (where: string, params: unknown[] = []) => {
    await dataSource.query(
      'ALTER TABLE users DISABLE TRIGGER trg_protect_system_user',
    );
    await dataSource.query(`DELETE FROM users WHERE ${where}`, params);
    await dataSource.query(
      'ALTER TABLE users ENABLE TRIGGER trg_protect_system_user',
    );
  };
  const isPublic = async () => {
    const list = await http().get('/api/stadiums').expect(200);
    const listed = (list.body as StadiumListItem[]).some(
      (s) => s.id === stadiumId,
    );
    const page = await http().get(`/api/stadiums/${stadiumId}`);
    expect(page.status).toBe(listed ? 200 : 404);
    return listed;
  };
  const findUser = async () => {
    const response = await http()
      .get('/api/admin/users')
      .set('Cookie', admin)
      .expect(200);
    return (response.body as AdminUser[]).find(
      (u) => u.email === managerEmail,
    )!;
  };
  const book = (hour: number) =>
    http()
      .post('/api/bookings')
      .send({
        fieldId,
        customerName: 'Ержан',
        customerPhone: '+77011234567',
        startTime: `${date}T${hour}:00:00+05:00`,
      });

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    setupApp(app);
    await app.init();
    dataSource = module.get(DataSource);

    // Супер-админ в системе один — убираем оставшегося от прошлого прогона.
    await dropAdmins('"isSystem" = true');
    adminId = (
      await module
        .get(UsersService)
        .createSystemSuperAdmin(adminEmail, await bcrypt.hash(password, 10))
    ).id;
    admin = await cookieOf(adminEmail);

    await http()
      .post('/api/auth/register')
      .send({
        email: managerEmail,
        password,
        username: `moderated_${stamp}`,
      })
      .expect(201);
    manager = await cookieOf(managerEmail);
    const stadium = await http()
      .post('/api/stadiums')
      .set('Cookie', manager)
      .send({ name: 'Арена на проверке', address: 'ул. 1' });
    stadiumId = (stadium.body as { id: string }).id;
    const field = await http().post('/api/fields').set('Cookie', manager).send({
      name: 'Поле',
      surface: 'grass',
      capacity: 10,
      pricePerHour: 100,
    });
    fieldId = (field.body as { id: string }).id;
  });

  afterAll(async () => {
    await dropAdmins('id = $1', [adminId]);
    await app.close();
  });

  it('закрыта для менеджера (403) и гостя (401)', async () => {
    for (const path of ['stadiums', 'users']) {
      await http().get(`/api/admin/${path}`).expect(401);
      await http().get(`/api/admin/${path}`).set('Cookie', manager).expect(403);
    }
    await patch(`/api/admin/users/${adminId}/block`, manager).expect(403);
  });

  it('показывает стадионы на проверке с менеджером и числом полей', async () => {
    const response = await http()
      .get('/api/admin/stadiums?status=pending')
      .set('Cookie', admin)
      .expect(200);
    const list = response.body as AdminStadium[];
    expect(list.every((s) => s.status === 'pending')).toBe(true);
    expect(list.find((s) => s.id === stadiumId)).toMatchObject({
      name: 'Арена на проверке',
      fieldsCount: 1,
      rejectionReason: null,
      manager: { email: managerEmail, isBlocked: false },
    });
    await http()
      .get('/api/admin/stadiums?status=unknown')
      .set('Cookie', admin)
      .expect(400);
  });

  it('отклоняет только с причиной, менеджер её видит, одобрение стирает', async () => {
    const reject = `/api/stadiums/${stadiumId}/reject`;
    await patch(reject, admin).expect(400);
    await patch(reject, admin, { reason: '      ' }).expect(400);
    await patch(reject, admin, { reason: ' Уточните адрес ' }).expect(200);

    const mine = await http().get('/api/stadiums/me').set('Cookie', manager);
    expect(mine.body).toMatchObject({
      status: 'rejected',
      rejectionReason: 'Уточните адрес',
    });

    await http()
      .post('/api/stadiums/me/resubmit')
      .set('Cookie', manager)
      .expect(200);
    const approved = await patch(
      `/api/stadiums/${stadiumId}/approve`,
      admin,
    ).expect(200);
    expect(approved.body).toMatchObject({
      status: 'approved',
      rejectionReason: null,
    });
    expect(await isPublic()).toBe(true);
  });

  it('причина отклонения не попадает в публичный ответ', async () => {
    const response = await http().get(`/api/stadiums/${stadiumId}`);
    expect(response.body).not.toHaveProperty('rejectionReason');
  });

  it('блокировка закрывает вход и сессию, прячет стадион, брони остаются', async () => {
    bookingId = ((await book(18).expect(201)).body as { id: string }).id;
    const user = await findUser();
    expect(user).toMatchObject({
      blockedAt: null,
      stadium: { id: stadiumId, status: 'approved' },
    });
    expect(user).not.toHaveProperty('passwordHash');

    await patch(`/api/admin/users/${user.id}/block`, admin).expect(200);

    expect((await findUser()).blockedAt).not.toBeNull();
    await http().get('/api/auth/me').set('Cookie', manager).expect(401);
    await login(managerEmail).expect(403);
    await http()
      .post('/api/auth/login')
      .send({ email: managerEmail, password: 'wrong-password' })
      .expect(401);
    expect(await isPublic()).toBe(false);
    await book(19).expect(404);
    await http().get(`/api/bookings/${bookingId}`).expect(200);
  });

  it('разблокировка возвращает доступ и стадион', async () => {
    const { id } = await findUser();
    await patch(`/api/admin/users/${id}/unblock`, admin).expect(200);
    await login(managerEmail).expect(200);
    expect(await isPublic()).toBe(true);
  });

  it('супер-админа заблокировать нельзя, и в списке его нет', async () => {
    await patch(`/api/admin/users/${adminId}/block`, admin).expect(403);
    const response = await http().get('/api/admin/users').set('Cookie', admin);
    expect((response.body as AdminUser[]).some((u) => u.id === adminId)).toBe(
      false,
    );
  });
});
