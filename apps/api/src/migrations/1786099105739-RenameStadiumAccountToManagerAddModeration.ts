import { MigrationInterface, QueryRunner } from 'typeorm';

export class RenameStadiumAccountToManagerAddModeration1786099105739 implements MigrationInterface {
  name = 'RenameStadiumAccountToManagerAddModeration1786099105739';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "stadiums" RENAME COLUMN "accountId" TO "managerId"`,
    );

    await queryRunner.query(
      `ALTER TABLE "stadiums" DROP CONSTRAINT "FK_stadiums_account"`,
    );
    await queryRunner.query(
      `ALTER TABLE "stadiums" ADD CONSTRAINT "FK_stadiums_manager" FOREIGN KEY ("managerId") REFERENCES "users"("id") ON DELETE RESTRICT`,
    );

    await queryRunner.query(
      `CREATE TYPE "public"."stadiums_status_enum" AS ENUM('pending', 'approved', 'rejected')`,
    );
    await queryRunner.query(
      `ALTER TABLE "stadiums" ADD "status" "public"."stadiums_status_enum" NOT NULL DEFAULT 'pending'`,
    );
    // Существующие (уже когда-то опубликованные) стадионы не должны пропасть из публичного списка
    await queryRunner.query(`UPDATE "stadiums" SET "status" = 'approved'`);

    await queryRunner.query(`ALTER TABLE "stadiums" ADD "approvedById" uuid`);
    await queryRunner.query(
      `ALTER TABLE "stadiums" ADD "approvedAt" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(
      `ALTER TABLE "stadiums" ADD CONSTRAINT "FK_stadiums_approvedBy" FOREIGN KEY ("approvedById") REFERENCES "users"("id") ON DELETE SET NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "stadiums" DROP CONSTRAINT "FK_stadiums_approvedBy"`,
    );
    await queryRunner.query(`ALTER TABLE "stadiums" DROP COLUMN "approvedAt"`);
    await queryRunner.query(
      `ALTER TABLE "stadiums" DROP COLUMN "approvedById"`,
    );
    await queryRunner.query(`ALTER TABLE "stadiums" DROP COLUMN "status"`);
    await queryRunner.query(`DROP TYPE "public"."stadiums_status_enum"`);

    await queryRunner.query(
      `ALTER TABLE "stadiums" DROP CONSTRAINT "FK_stadiums_manager"`,
    );
    await queryRunner.query(
      `ALTER TABLE "stadiums" ADD CONSTRAINT "FK_stadiums_account" FOREIGN KEY ("managerId") REFERENCES "users"("id") ON DELETE CASCADE`,
    );

    await queryRunner.query(
      `ALTER TABLE "stadiums" RENAME COLUMN "managerId" TO "accountId"`,
    );
  }
}
