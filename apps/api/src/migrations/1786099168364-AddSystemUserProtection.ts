import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSystemUserProtection1786099168364 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE OR REPLACE FUNCTION protect_system_user() RETURNS trigger AS $$
            BEGIN
              IF TG_OP = 'DELETE' THEN
                IF OLD."isSystem" THEN
                  RAISE EXCEPTION 'Cannot delete a system user (id=%)', OLD.id;
                END IF;
                RETURN OLD;
              ELSIF TG_OP = 'UPDATE' THEN
                IF OLD."isSystem" AND (NEW.role IS DISTINCT FROM OLD.role OR NEW."isSystem" IS DISTINCT FROM OLD."isSystem") THEN
                  RAISE EXCEPTION 'Cannot change role/isSystem of a system user (id=%)', OLD.id;
                END IF;
                RETURN NEW;
              END IF;
              RETURN NULL;
            END;
            $$ LANGUAGE plpgsql
        `);

    await queryRunner.query(`
            CREATE TRIGGER trg_protect_system_user
            BEFORE UPDATE OR DELETE ON "users"
            FOR EACH ROW EXECUTE FUNCTION protect_system_user()
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TRIGGER trg_protect_system_user ON "users"`);
    await queryRunner.query(`DROP FUNCTION protect_system_user()`);
  }
}
