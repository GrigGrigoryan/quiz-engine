import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddRussianTranslations1700000000003 implements MigrationInterface {
  name = 'AddRussianTranslations1700000000003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "questions"
        ADD COLUMN IF NOT EXISTS "question_text_ru" text,
        ADD COLUMN IF NOT EXISTS "options_ru" jsonb
    `);

    await queryRunner.query(`
      ALTER TABLE "quizzes"
        ADD COLUMN IF NOT EXISTS "title_ru" character varying,
        ADD COLUMN IF NOT EXISTS "description_ru" text
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "questions" DROP COLUMN IF EXISTS "question_text_ru"`);
    await queryRunner.query(`ALTER TABLE "questions" DROP COLUMN IF EXISTS "options_ru"`);
    await queryRunner.query(`ALTER TABLE "quizzes" DROP COLUMN IF EXISTS "title_ru"`);
    await queryRunner.query(`ALTER TABLE "quizzes" DROP COLUMN IF EXISTS "description_ru"`);
  }
}
