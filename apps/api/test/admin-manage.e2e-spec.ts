import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import type {
  AdminApplication,
  AdminBooking,
  AdminCreateStadiumResponse,
  AdminStadium,
  AdminSummary,
  AdminUser,
  AuthUser,
  Availability,
  ManagerField,
  TemporaryPassword,
} from '@footpro/shared';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { setupApp } from './../src/setup-app';
import { addDays, toStadiumLocal } from './../src/shared/utils/stadium-time';
import { createSuperAdmin } from './super-admin';

describe('Управление из админки (e2e)', () => {
  let app: INestApplication<App>;
  let superAdmin: Awaited<ReturnType<typeof createSuperAdmin>>;
  let admin: string;
  let manager: string;
  let stadiumId: string;
  let fieldId: string;
  let applicationId: string;
  let temporaryPassword: string;

  const stamp = Date.now();
  const adminEmail = `root_${stamp}@stadium.kz`;
  const managerEmail = `owner_${stamp}@stadium.kz`;
  const newPassword = 'my-own-password';
  const date = addDays(toStadiumLocal(new Date()).date, 60);

  const http = () => request(app.getHttpServer());
  const as = (cookie: string) => ({
    get: (url: string) => http().get(`/api${url}`).set('Cookie', cookie),
    post: (url: string, body?: object) =>
      http().post(`/api${url}`).set('Cookie', cookie).send(body),
    patch: (url: string, body?: object) =>
      http().patch(`/api${url}`).set('Cookie', cookie).send(body),
    delete: (url: string) => http().delete(`/api${url}`).set('Cookie', cookie),
  });
  const login = async (email: string, password: string) =>
    (await http().post('/api/auth/login').send({ email, password }).expect(200))
      .headers['set-cookie'][0];
  const findUser = async (email: string) =>
    (
      (await as(admin).get('/admin/users').expect(200)).body as AdminUser[]
    ).find((u) => u.email === email);

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    setupApp(app);
    await app.init();
    superAdmin = await createSuperAdmin(app, adminEmail, 'secret123');
    admin = await login(adminEmail, 'secret123');
  });

  afterAll(async () => {
    await superAdmin.remove();
    await app.close();
  });

  it('заявка принимается без входа и попадает в список', async () => {
    const send = (body: object) => http().post('/api/applications').send(body);
    await send({ contactName: 'Е', phone: '123', stadiumName: '' }).expect(400);
    await send({
      contactName: ' Ержан ',
      phone: '+77011234567',
      stadiumName: `Заявка ${stamp}`,
      district: 'turan',
      comment: '',
    }).expect(204);

    const list = (await as(admin).get('/admin/applications').expect(200))
      .body as AdminApplication[];
    const application = list.find((a) => a.stadiumName === `Заявка ${stamp}`)!;
    expect(application).toMatchObject({
      status: 'new',
      contactName: 'Ержан',
      comment: null,
    });
    applicationId = application.id;
    await http().get('/api/admin/applications').expect(401);
  });

  it('нужен ровно один менеджер: новый или существующий', async () => {
    const base = { name: 'Арена', address: 'ул. 1' };
    await as(admin).post('/admin/stadiums', base).expect(400);
    await as(admin)
      .post('/admin/stadiums', {
        ...base,
        managerId: superAdmin.id,
        newManager: { email: 'x@x.kz', username: 'xxx' },
      })
      .expect(400);
    await as(admin)
      .post('/admin/stadiums', { ...base, managerId: superAdmin.id })
      .expect(404);
  });

  it('сбой на заявке откатывает и менеджера, и стадион', async () => {
    const email = `rollback_${stamp}@stadium.kz`;
    await as(admin)
      .post('/admin/stadiums', {
        name: 'Не создастся',
        address: 'ул. 1',
        newManager: { email, username: `rollback_${stamp}` },
        applicationId: '00000000-0000-4000-8000-000000000000',
      })
      .expect(404);
    expect(await findUser(email)).toBeUndefined();
  });

  it('создаёт кабинет из заявки: стадион сразу опубликован', async () => {
    const response = await as(admin)
      .post('/admin/stadiums', {
        name: 'Арена из заявки',
        address: 'ул. 1',
        district: 'turan',
        newManager: { email: managerEmail, username: `owner_${stamp}` },
        applicationId,
      })
      .expect(201);
    const created = response.body as AdminCreateStadiumResponse;
    stadiumId = created.id;
    temporaryPassword = created.temporaryPassword!;
    expect(temporaryPassword).toHaveLength(12);

    await http().get(`/api/stadiums/${stadiumId}`).expect(200);
    const list = (await as(admin).get('/admin/applications'))
      .body as AdminApplication[];
    expect(list.find((a) => a.id === applicationId)?.status).toBe('approved');
    await as(admin)
      .patch(`/admin/applications/${applicationId}/reject`)
      .expect(409);
  });

  it('временный пароль пускает только к смене пароля', async () => {
    manager = await login(managerEmail, temporaryPassword);
    const me = (await as(manager).get('/auth/me').expect(200)).body as AuthUser;
    expect(me.mustChangePassword).toBe(true);
    await as(manager).get('/stadiums/me').expect(403);
    await as(manager).get('/bookings').expect(403);

    const change = (currentPassword: string, next: string) =>
      as(manager).post('/auth/password', {
        currentPassword,
        newPassword: next,
      });
    await change('wrong', newPassword).expect(400);
    await change(temporaryPassword, temporaryPassword).expect(409);
    await change(temporaryPassword, 'short').expect(400);
    const changed = await change(temporaryPassword, newPassword).expect(204);

    manager = changed.headers['set-cookie'][0];
    await as(manager).get('/stadiums/me').expect(200);
    await http()
      .post('/api/auth/login')
      .send({ email: managerEmail, password: temporaryPassword })
      .expect(401);
  });

  it('правит менеджера; занятый email — 409; супер-админа не трогает', async () => {
    const user = (await findUser(managerEmail))!;
    await as(admin)
      .patch(`/admin/users/${user.id}`, { username: `renamed_${stamp}` })
      .expect(200);
    expect((await findUser(managerEmail))?.username).toBe(`renamed_${stamp}`);
    await as(admin)
      .patch(`/admin/users/${user.id}`, { email: adminEmail })
      .expect(409);
    await as(admin)
      .patch(`/admin/users/${superAdmin.id}`, { username: 'hacked' })
      .expect(404);
    await as(admin).post(`/admin/users/${superAdmin.id}/password`).expect(404);
  });

  it('создаёт менеджера без стадиона и потом даёт ему стадион', async () => {
    const email = `free_${stamp}@stadium.kz`;
    const body = { email, username: `free_${stamp}` };
    const created = await as(admin).post('/admin/users', body).expect(201);
    expect((created.body as TemporaryPassword).temporaryPassword).toBeTruthy();
    await as(admin).post('/admin/users', body).expect(409);

    const { id } = (await findUser(email))!;
    const stadium = { name: 'Второй', address: 'ул. 2', managerId: id };
    const response = await as(admin)
      .post('/admin/stadiums', stadium)
      .expect(201);
    expect(response.body).toMatchObject({ temporaryPassword: null });
    await as(admin).post('/admin/stadiums', stadium).expect(409);
  });

  it('правит стадион без повторной проверки', async () => {
    const response = await as(admin)
      .patch(`/admin/stadiums/${stadiumId}`, { name: 'Новое имя' })
      .expect(200);
    expect(response.body as AdminStadium).toMatchObject({
      name: 'Новое имя',
      status: 'approved',
      manager: { email: managerEmail },
    });
  });

  it('управляет полями и бронями любого стадиона', async () => {
    const field = await as(admin)
      .post(`/admin/stadiums/${stadiumId}/fields`, {
        name: 'Поле',
        surface: 'grass',
        capacity: 10,
        pricePerHour: 5000,
      })
      .expect(201);
    fieldId = (field.body as ManagerField).id;
    await as(admin)
      .patch(`/admin/fields/${fieldId}`, { pricePerHour: 7000 })
      .expect(200);

    const booking = (hour: number) => ({
      fieldId,
      customerName: 'Гость',
      customerPhone: '+77011234567',
      startTime: `${date}T${hour}:00:00+05:00`,
    });
    const manual = await as(admin)
      .post('/admin/bookings', booking(20))
      .expect(201);
    expect(manual.body).toMatchObject({ status: 'confirmed', price: 7000 });
    await as(admin).post('/admin/bookings', booking(20)).expect(409);
    await http().post('/api/bookings').send(booking(18)).expect(201);

    const query = `/admin/bookings?stadiumId=${stadiumId}&date=${date}`;
    const list = (await as(admin).get(query).expect(200))
      .body as AdminBooking[];
    expect(list.map((b) => [b.start, b.status, b.stadium.name])).toEqual([
      ['18:00', 'reserved', 'Новое имя'],
      ['20:00', 'confirmed', 'Новое имя'],
    ]);
    await as(admin).patch(`/admin/bookings/${list[0].id}/confirm`).expect(200);
    await as(admin).patch(`/admin/bookings/${list[0].id}/cancel`).expect(200);
    await as(admin).delete(`/admin/fields/${fieldId}`).expect(409);

    const grid = await as(admin)
      .get(`/admin/stadiums/${stadiumId}/availability?date=${date}`)
      .expect(200);
    const slots = (grid.body as Availability).fields[0].slots;
    expect(slots.find((s) => s.start === '20:00')?.status).toBe('busy');
    expect(slots.find((s) => s.start === '18:00')?.status).toBe('free');
  });

  it('сводка считает по всем стадионам', async () => {
    const summary = (await as(admin).get('/admin/summary').expect(200))
      .body as AdminSummary;
    expect(summary.approvedStadiums).toBeGreaterThanOrEqual(2);
    expect(Object.values(summary).every((n) => n >= 0)).toBe(true);
  });

  it('всё это закрыто для менеджера', async () => {
    const own = as(manager);
    await own.get('/admin/summary').expect(403);
    await own.get('/admin/bookings').expect(403);
    await own.post('/admin/users', {}).expect(403);
    await own.post('/admin/stadiums', {}).expect(403);
    await own.patch(`/admin/stadiums/${stadiumId}`, {}).expect(403);
    await own.patch(`/admin/fields/${fieldId}`, {}).expect(403);
  });

  it('сброс пароля завершает сессию менеджера', async () => {
    const { id } = (await findUser(managerEmail))!;
    // iat в токене — с точностью до секунды.
    await new Promise((resolve) => setTimeout(resolve, 1100));
    const reset = await as(admin)
      .post(`/admin/users/${id}/password`)
      .expect(201);
    await as(manager).get('/auth/me').expect(401);
    const { temporaryPassword: next } = reset.body as TemporaryPassword;
    await login(managerEmail, next);
  });
});
