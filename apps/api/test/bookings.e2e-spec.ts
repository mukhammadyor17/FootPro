import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from './../src/app.module';
import { HttpExceptionFilter } from './../src/core/filters/http-exception.filter';

describe('Bookings (e2e) — public booking flow', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let stadiumId: string;
  let fieldId: string;
  let bookingId: string;

  const email = `e2e_${Date.now()}@stadium.kz`;
  const username = `e2e_booking_${Date.now()}`;
  const password = 'secret123';
  // 18:00 и 19:00 по Шымкенту (UTC+5), далеко в будущем
  const date = '2027-01-15';
  const startTime = '2027-01-15T13:00:00.000Z';
  const nextStartTime = '2027-01-15T14:00:00.000Z';

  const book = (overrides: Record<string, unknown> = {}) =>
    request(app.getHttpServer())
      .post('/bookings')
      .send({
        fieldId,
        customerName: 'Ержан',
        customerPhone: '+77011234567',
        startTime,
        ...overrides,
      });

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
    dataSource = moduleFixture.get(DataSource);

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, password, username });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password });
    const { access_token: token } = loginResponse.body as {
      access_token: string;
    };

    const stadiumResponse = await request(app.getHttpServer())
      .post('/stadiums')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'E2E Arena',
        address: 'Test address',
        district: 'turan',
        phone: '77011234567',
      });
    ({ id: stadiumId } = stadiumResponse.body as { id: string });

    const fieldResponse = await request(app.getHttpServer())
      .post('/fields')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'E2E Field',
        surface: 'grass',
        capacity: 10,
        pricePerHour: 15000,
      });
    ({ id: fieldId } = fieldResponse.body as { id: string });
  });

  afterAll(async () => {
    await app.close();
  });

  it('refuses bookings while the stadium is pending moderation', async () => {
    const response = await book();
    expect(response.status).toBe(404);
  });

  it('hides fields and availability of a pending stadium', async () => {
    const fields = await request(app.getHttpServer()).get(
      `/stadiums/${stadiumId}/fields`,
    );
    const availability = await request(app.getHttpServer()).get(
      `/stadiums/${stadiumId}/availability?date=${date}`,
    );
    expect(fields.status).toBe(404);
    expect(availability.status).toBe(404);
  });

  it('creates the first booking once the stadium is approved', async () => {
    // Модерация проверяется в stadiums.e2e-spec — здесь одобряем напрямую.
    await dataSource.query(
      `UPDATE stadiums SET status = 'approved' WHERE id = $1`,
      [stadiumId],
    );

    const response = await book();
    const body = response.body as {
      id: string;
      status: string;
      reservedUntil: string;
    };
    expect(response.status).toBe(201);
    expect(body.status).toBe('reserved');
    bookingId = body.id;
  });

  it('rejects an overlapping booking for the same field with 409', async () => {
    const response = await book({ customerName: 'Someone Else' });
    expect(response.status).toBe(409);
  });

  it('accepts a booking for a different, non-overlapping slot', async () => {
    const response = await book({ startTime: nextStartTime });
    expect(response.status).toBe(201);
  });

  it.each([
    ['in the past', '2020-01-15T13:00:00.000Z'],
    ['not on the hour', '2027-01-15T13:30:00.000Z'],
    ['outside working hours (23:00 local)', '2027-01-15T18:00:00.000Z'],
  ])('rejects a slot %s with 400', async (_, badStart) => {
    const response = await book({ startTime: badStart });
    expect(response.status).toBe(400);
  });

  it('shows the day availability in local time for all fields', async () => {
    const response = await request(app.getHttpServer()).get(
      `/stadiums/${stadiumId}/availability?date=${date}`,
    );
    expect(response.status).toBe(200);
    const body = response.body as {
      date: string;
      fields: {
        fieldId: string;
        slots: { start: string; status: string; price: number }[];
      }[];
    };
    const slots = body.fields.find((f) => f.fieldId === fieldId)!.slots;
    const at = (start: string) => slots.find((s) => s.start === start);
    expect(at('18:00')).toMatchObject({ status: 'reserved', price: 15000 });
    expect(at('19:00')?.status).toBe('reserved');
    expect(at('20:00')?.status).toBe('free');
  });

  it('returns the public booking status by id', async () => {
    const response = await request(app.getHttpServer()).get(
      `/bookings/${bookingId}`,
    );
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: bookingId,
      status: 'reserved',
      date,
      start: '18:00',
      end: '19:00',
      stadium: { id: stadiumId, name: 'E2E Arena', phone: '77011234567' },
      field: { id: fieldId, name: 'E2E Field' },
    });
  });

  it('returns 404 for an unknown booking and 400 for a malformed id', async () => {
    const unknown = await request(app.getHttpServer()).get(
      '/bookings/00000000-0000-4000-8000-000000000000',
    );
    const malformed = await request(app.getHttpServer()).get(
      '/bookings/not-a-uuid',
    );
    expect(unknown.status).toBe(404);
    expect(malformed.status).toBe(400);
  });
});
