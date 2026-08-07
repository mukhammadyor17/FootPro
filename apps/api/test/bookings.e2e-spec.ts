import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { HttpExceptionFilter } from './../src/core/filters/http-exception.filter';

describe('Bookings (e2e) — double booking conflict', () => {
  let app: INestApplication<App>;
  let fieldId: string;

  const email = `e2e_${Date.now()}@stadium.uz`;
  const username = `e2e_booking_${Date.now()}`;
  const password = 'secret123';
  const startTime = '2027-01-15T18:00:00.000Z';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, password, username });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password });
    const { access_token: token } = loginResponse.body as {
      access_token: string;
    };

    await request(app.getHttpServer())
      .post('/stadiums')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'E2E Arena', address: 'Test address' });

    const fieldResponse = await request(app.getHttpServer())
      .post('/fields')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'E2E Field',
        surface: 'grass',
        capacity: 10,
        pricePerHour: 100,
      });
    ({ id: fieldId } = fieldResponse.body as { id: string });
  });

  afterAll(async () => {
    await app.close();
  });

  it('creates the first booking for a slot', async () => {
    const response = await request(app.getHttpServer()).post('/bookings').send({
      fieldId,
      customerName: 'Alisher',
      customerPhone: '+998901234567',
      startTime,
    });

    const body = response.body as { status: string };
    expect(response.status).toBe(201);
    expect(body.status).toBe('reserved');
  });

  it('rejects an overlapping booking for the same field with 409', async () => {
    const response = await request(app.getHttpServer()).post('/bookings').send({
      fieldId,
      customerName: 'Someone Else',
      customerPhone: '+998907654321',
      startTime,
    });

    expect(response.status).toBe(409);
  });

  it('accepts a booking for a different, non-overlapping slot', async () => {
    const response = await request(app.getHttpServer()).post('/bookings').send({
      fieldId,
      customerName: 'Someone Else',
      customerPhone: '+998907654321',
      startTime: '2027-01-15T19:00:00.000Z',
    });

    expect(response.status).toBe(201);
  });
});
