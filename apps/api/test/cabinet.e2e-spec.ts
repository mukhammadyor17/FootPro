import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import type {
  AuthUser,
  Availability,
  ManagerBooking,
  ManagerField,
} from '@footpro/shared';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from './../src/app.module';
import { setupApp } from './../src/setup-app';
import { addDays, toStadiumLocal } from './../src/shared/utils/stadium-time';

describe('Кабинет менеджера (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let stadiumId: string;
  let fieldId: string;
  let cookie: string;
  let strangerCookie: string;

  const stamp = Date.now();
  const password = 'secret123';
  const date = addDays(toStadiumLocal(new Date()).date, 40);
  const at = (hour: number) => `${date}T${hour}:00:00+05:00`;

  const http = () => request(app.getHttpServer());
  const login = async (name: string) => {
    const email = `${name}_${stamp}@stadium.kz`;
    await http()
      .post('/api/auth/register')
      .send({ email, password, username: `${name}_${stamp}` })
      .expect(201);
    const response = await http()
      .post('/api/auth/login')
      .send({ email, password })
      .expect(200);
    return response.headers['set-cookie'][0];
  };
  const list = async (query = '') =>
    (
      await http()
        .get(`/api/bookings${query}`)
        .set('Cookie', cookie)
        .expect(200)
    ).body as ManagerBooking[];
  const guest = (hour: number, customerName = 'Ержан') =>
    http()
      .post('/api/bookings')
      .send({
        fieldId,
        customerName,
        customerPhone: '+77011234567',
        startTime: at(hour),
      });

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    setupApp(app);
    await app.init();
    dataSource = module.get(DataSource);

    cookie = await login('cabinet');
    strangerCookie = await login('stranger');
  });

  afterAll(async () => {
    await app.close();
  });

  it('cookie входа недоступна скриптам и не уходит с чужих сайтов', () => {
    expect(cookie).toMatch(/^footpro_session=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Path=\/api/i);
  });

  it('вход по cookie работает, без неё — 401, выход её стирает', async () => {
    const me = await http().get('/api/auth/me').set('Cookie', cookie);
    expect((me.body as AuthUser).role).toBe('stadium_manager');
    await http().get('/api/auth/me').expect(401);

    const logout = await http().post('/api/auth/logout').expect(204);
    expect(logout.headers['set-cookie'][0]).toMatch(/^footpro_session=;/);
  });

  it('удалённый пользователь теряет доступ сразу', async () => {
    const goneCookie = await login('gone');
    await http().get('/api/auth/me').set('Cookie', goneCookie).expect(200);
    await dataSource.query('DELETE FROM users WHERE email = $1', [
      `gone_${stamp}@stadium.kz`,
    ]);
    await http().get('/api/auth/me').set('Cookie', goneCookie).expect(401);
  });

  it('стадион, поле и сетка доступны менеджеру ещё до одобрения', async () => {
    await http().get('/api/stadiums/me').set('Cookie', cookie).expect(404);
    const stadium = await http()
      .post('/api/stadiums')
      .set('Cookie', cookie)
      .send({ name: 'Кабинет Арена', address: 'ул. 1', district: null })
      .expect(201);
    stadiumId = (stadium.body as { id: string }).id;

    const field = await http()
      .post('/api/fields')
      .set('Cookie', cookie)
      .send({
        name: 'Поле 1',
        surface: 'grass',
        capacity: 10,
        pricePerHour: 9000,
      })
      .expect(201);
    fieldId = (field.body as ManagerField).id;

    const grid = await http()
      .get(`/api/bookings/availability?date=${date}`)
      .set('Cookie', cookie)
      .expect(200);
    expect((grid.body as Availability).fields[0].slots).toHaveLength(15);
  });

  it('отклонённый стадион отправляется на проверку снова, одобренный — нет', async () => {
    const resubmit = () =>
      http().post('/api/stadiums/me/resubmit').set('Cookie', cookie);
    const setStatus = (status: string) =>
      dataSource.query('UPDATE stadiums SET status = $1 WHERE id = $2', [
        status,
        stadiumId,
      ]);

    await setStatus('rejected');
    const response = await resubmit().expect(200);
    expect(response.body).toMatchObject({ status: 'pending' });

    await setStatus('approved');
    await resubmit().expect(409);
  });

  it('ручная бронь сразу подтверждена и занимает слот', async () => {
    const manual = (session: string) =>
      http()
        .post('/api/bookings/manual')
        .set('Cookie', session)
        .send({
          fieldId,
          customerName: 'По звонку',
          customerPhone: '+77017654321',
          startTime: at(20),
        });

    const created = await manual(cookie).expect(201);
    expect(created.body).toMatchObject({ status: 'confirmed', price: 9000 });
    await manual(cookie).expect(409);
    await guest(20).expect(409);
    await manual(strangerCookie).expect(404);
    await http()
      .post('/api/bookings/manual')
      .send({ fieldId, startTime: at(21) })
      .expect(401);
  });

  it('список: ждущие первыми, фильтры по дате и статусу, чужого не видно', async () => {
    await guest(19, 'Вечер').expect(201);
    await guest(10, 'Утро').expect(201);

    const day = await list(`?date=${date}`);
    expect(day.map((b) => [b.customerName, b.status])).toEqual([
      ['Вечер', 'reserved'],
      ['Утро', 'reserved'],
      ['По звонку', 'confirmed'],
    ]);
    expect(day[0]).toMatchObject({
      field: { id: fieldId, name: 'Поле 1' },
      date,
      start: '19:00',
      end: '20:00',
      customerPhone: '+77011234567',
    });
    expect(await list('?status=confirmed')).toHaveLength(1);
    expect(await list(`?date=${addDays(date, 1)}`)).toEqual([]);

    await http().get('/api/bookings').expect(401);
    await http()
      .get('/api/bookings?date=завтра')
      .set('Cookie', cookie)
      .expect(400);
    const stranger = await http()
      .get('/api/bookings')
      .set('Cookie', strangerCookie);
    expect(stranger.status).toBe(404);
  });

  it('подтверждение, отмена и просрочка', async () => {
    const [evening, morning] = await list('?status=reserved');
    const act = (id: string, action: string, session = cookie) =>
      http().patch(`/api/bookings/${id}/${action}`).set('Cookie', session);

    await act(evening.id, 'confirm', strangerCookie).expect(404);
    await act(evening.id, 'confirm').expect(200);
    await act(evening.id, 'cancel').expect(200);
    await guest(19).expect(201); // слот освободился
    await act('not-a-uuid', 'confirm').expect(400);

    await dataSource.query(
      `UPDATE bookings SET "reservedUntil" = now() - interval '1 second' WHERE id = $1`,
      [morning.id],
    );
    await act(morning.id, 'confirm').expect(409);
    expect((await list('?status=expired')).map((b) => b.id)).toEqual([
      morning.id,
    ]);
  });

  it('поле с бронями удалить нельзя, пустое — можно', async () => {
    await http()
      .delete(`/api/fields/${fieldId}`)
      .set('Cookie', cookie)
      .expect(409);
    expect((await list(`?date=${date}`)).length).toBeGreaterThan(0);

    const empty = await http().post('/api/fields').set('Cookie', cookie).send({
      name: 'Поле 2',
      surface: 'indoor',
      capacity: 8,
      pricePerHour: 1,
    });
    await http()
      .delete(`/api/fields/${(empty.body as ManagerField).id}`)
      .set('Cookie', cookie)
      .expect(200);
  });
});
