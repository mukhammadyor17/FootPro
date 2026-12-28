import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddApplicationsAndTemporaryPasswords1798477200000 implements MigrationInterface {
  name = 'AddApplicationsAndTemporaryPasswords1798477200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."applications_status_enum" AS ENUM('new', 'approved', 'rejected')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."applications_district_enum" AS ENUM('al_farabi', 'abay', 'enbekshi', 'karatau', 'turan')`,
    );
    await queryRunner.query(
      `CREATE TABLE "applications" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "status" "public"."applications_status_enum" NOT NULL DEFAULT 'new', "contactName" character varying(100) NOT NULL, "phone" character varying(16) NOT NULL, "stadiumName" character varying(200) NOT NULL, "district" "public"."applications_district_enum", "comment" text, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "processedAt" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_applications" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD "mustChangePassword" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD "sessionsValidFrom" TIMESTAMP WITH TIME ZONE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "sessionsValidFrom"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "mustChangePassword"`,
    );
    await queryRunner.query(`DROP TABLE "applications"`);
    await queryRunner.query(`DROP TYPE "public"."applications_district_enum"`);
    await queryRunner.query(`DROP TYPE "public"."applications_status_enum"`);
  }
}
