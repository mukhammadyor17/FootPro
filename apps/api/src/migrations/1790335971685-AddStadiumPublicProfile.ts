import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddStadiumPublicProfile1790335971685 implements MigrationInterface {
  name = 'AddStadiumPublicProfile1790335971685';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."stadiums_district_enum" AS ENUM('al_farabi', 'abay', 'enbekshi', 'karatau', 'turan')`,
    );
    await queryRunner.query(
      `ALTER TABLE "stadiums" ADD "district" "public"."stadiums_district_enum"`,
    );
    await queryRunner.query(`ALTER TABLE "stadiums" ADD "description" text`);
    await queryRunner.query(
      `ALTER TABLE "stadiums" ADD "phone" character varying(11)`,
    );
    await queryRunner.query(
      `ALTER TABLE "stadiums" ADD "photoUrl" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "stadiums" DROP COLUMN "photoUrl"`);
    await queryRunner.query(`ALTER TABLE "stadiums" DROP COLUMN "phone"`);
    await queryRunner.query(`ALTER TABLE "stadiums" DROP COLUMN "description"`);
    await queryRunner.query(`ALTER TABLE "stadiums" DROP COLUMN "district"`);
    await queryRunner.query(`DROP TYPE "public"."stadiums_district_enum"`);
  }
}
