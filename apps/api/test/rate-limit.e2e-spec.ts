import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { setupApp } from './../src/setup-app';

describe('Лимиты запросов (e2e)', () => {
  let app: INestApplication<App>;

  const post = (url: string, ip: string, body: object = {}) =>
    request(app.getHttpServer())
      .post(url)
      .set('X-Forwarded-For', ip)
      .send(body);
  const statuses = async (count: number, send: () => request.Test) => {
    const result: number[] = [];
    for (let i = 0; i < count; i++) {
      result.push((await send()).status);
    }
    return result;
  };

  beforeAll(async () => {
    process.env.RATE_LIMIT_ENABLED = 'true';
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    setupApp(app);
    await app.init();
  });

  afterAll(async () => {
    process.env.RATE_LIMIT_ENABLED = 'false';
    await app.close();
  });

  it('вход: 5 попыток в минуту, дальше 429 с Retry-After', async () => {
    const login = () =>
      post('/api/auth/login', '203.0.113.1', {
        email: 'nobody@stadium.kz',
        password: 'wrong-password',
      });
    expect(await statuses(5, login)).toEqual(Array<number>(5).fill(401));

    const blocked = await login();
    expect(blocked.status).toBe(429);
    const retryAfter = Number(blocked.headers['retry-after']);
    expect(retryAfter).toBeGreaterThan(0);
    expect(retryAfter).toBeLessThanOrEqual(60);
  });

  it('другой адрес не страдает, подделанный X-Forwarded-For не помогает', async () => {
    const body = { email: 'nobody@stadium.kz', password: 'wrong-password' };
    expect((await post('/api/auth/login', '203.0.113.2', body)).status).toBe(
      401,
    );
    // Последний адрес дописывает наш прокси, первый прислал клиент.
    expect(
      (await post('/api/auth/login', '198.51.100.9, 203.0.113.1', body)).status,
    ).toBe(429);
  });

  it('регистрация: 5 в час', async () => {
    const register = () => post('/api/auth/register', '203.0.113.3');
    expect(await statuses(6, register)).toEqual([
      ...Array<number>(5).fill(400),
      429,
    ]);
  });

  it('брони: 10 в час, у каждого действия свой счётчик', async () => {
    const ip = '203.0.113.4';
    const book = () => post('/api/bookings', ip);
    expect(await statuses(11, book)).toEqual([
      ...Array<number>(10).fill(400),
      429,
    ]);
    expect((await post('/api/auth/login', ip)).status).toBe(400);
  });

  it('чтение не ограничено', async () => {
    const list = () =>
      request(app.getHttpServer())
        .get('/api/stadiums')
        .set('X-Forwarded-For', '203.0.113.4');
    expect(new Set(await statuses(30, list))).toEqual(new Set([200]));
  });
});
