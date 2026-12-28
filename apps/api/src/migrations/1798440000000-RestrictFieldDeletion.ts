import { MigrationInterface, QueryRunner } from 'typeorm';

/** Поле с бронями удалить нельзя: раньше CASCADE стирал вместе с ним все брони. */
export class RestrictFieldDeletion1798440000000 implements MigrationInterface {
  name = 'RestrictFieldDeletion1798440000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bookings" DROP CONSTRAINT "FK_bookings_field"`,
    );
    await queryRunner.query(
      `ALTER TABLE "bookings" ADD CONSTRAINT "FK_bookings_field" FOREIGN KEY ("fieldId") REFERENCES "fields"("id") ON DELETE RESTRICT`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bookings" DROP CONSTRAINT "FK_bookings_field"`,
    );
    await queryRunner.query(
      `ALTER TABLE "bookings" ADD CONSTRAINT "FK_bookings_field" FOREIGN KEY ("fieldId") REFERENCES "fields"("id") ON DELETE CASCADE`,
    );
  }
}
