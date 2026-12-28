import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddRejectionReasonAndUserBlocking1798443600000 implements MigrationInterface {
  name = 'AddRejectionReasonAndUserBlocking1798443600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "stadiums" ADD "rejectionReason" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD "blockedAt" TIMESTAMP WITH TIME ZONE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "blockedAt"`);
    await queryRunner.query(
      `ALTER TABLE "stadiums" DROP COLUMN "rejectionReason"`,
    );
  }
}
