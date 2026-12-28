import { MigrationInterface, QueryRunner } from 'typeorm';

export class StadiumsAndFieldsInit1785747279082 implements MigrationInterface {
  name = 'StadiumsAndFieldsInit1785747279082';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."fields_surface_enum" AS ENUM('grass', 'artificial_turf', 'indoor')`,
    );
    await queryRunner.query(
      `CREATE TABLE "fields" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "stadiumId" uuid NOT NULL, "name" character varying NOT NULL, "surface" "public"."fields_surface_enum" NOT NULL, "capacity" integer NOT NULL, "pricePerHour" numeric(10,2) NOT NULL, "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_ee7a215c6cd77a59e2cb3b59d41" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "stadiums" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "accountId" uuid NOT NULL, "name" character varying NOT NULL, "address" character varying NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_96983fca62f541d65959bdc7656" UNIQUE ("accountId"), CONSTRAINT "PK_fa5fb6b39622ba448ddbb198e03" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "stadiums" ADD CONSTRAINT "FK_stadiums_account" FOREIGN KEY ("accountId") REFERENCES "accounts"("id") ON DELETE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "fields" ADD CONSTRAINT "FK_fields_stadium" FOREIGN KEY ("stadiumId") REFERENCES "stadiums"("id") ON DELETE CASCADE`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fields_stadiumId" ON "fields" ("stadiumId")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_fields_stadiumId"`);
    await queryRunner.query(
      `ALTER TABLE "fields" DROP CONSTRAINT "FK_fields_stadium"`,
    );
    await queryRunner.query(
      `ALTER TABLE "stadiums" DROP CONSTRAINT "FK_stadiums_account"`,
    );
    await queryRunner.query(`DROP TABLE "fields"`);
    await queryRunner.query(`DROP TABLE "stadiums"`);
    await queryRunner.query(`DROP TYPE "public"."fields_surface_enum"`);
  }
}
