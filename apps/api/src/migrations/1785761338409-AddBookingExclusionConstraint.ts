import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBookingExclusionConstraint1785761338409 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS btree_gist`);
    await queryRunner.query(`
            ALTER TABLE "bookings"
            ADD CONSTRAINT "no_overlapping_bookings"
            EXCLUDE USING gist (
                "fieldId" WITH =,
                tstzrange("startTime", "endTime") WITH &&
            )
            WHERE (status IN ('reserved', 'confirmed'))
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bookings" DROP CONSTRAINT "no_overlapping_bookings"`,
    );
  }
}
