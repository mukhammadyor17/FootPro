import { DataSource } from 'typeorm';
import { config } from './../src/core/database/orm.config';

describe('Схема БД (e2e)', () => {
  let dataSource: DataSource;

  beforeAll(async () => {
    dataSource = await new DataSource(config).initialize();
  });

  afterAll(async () => {
    await dataSource.destroy();
  });

  it('entity совпадают с миграциями — migration:generate ничего не предложит', async () => {
    const diff = await dataSource.driver.createSchemaBuilder().log();
    expect(diff.upQueries.map((q) => q.query)).toEqual([]);
  });

  it('constraint против двойных броней на месте', async () => {
    const rows = await dataSource.query<{ def: string }[]>(
      `SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint
       WHERE conname = 'no_overlapping_bookings'`,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].def).toContain('tstzrange("startTime", "endTime") WITH &&');
  });
});
