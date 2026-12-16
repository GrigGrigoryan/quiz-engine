import { MigrationInterface, QueryRunner } from 'typeorm';

export class AttemptIntegrity1700000000004 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Refreshing these on every write or read cost more than querying the tables,
    // which are indexed on user_id and quiz_id.
    await queryRunner.query(`DROP MATERIALIZED VIEW IF EXISTS quiz_attempt_summary`);
    await queryRunner.query(`DROP MATERIALIZED VIEW IF EXISTS answer_detail`);
    await queryRunner.query(`DROP MATERIALIZED VIEW IF EXISTS quiz_summary`);

    // The limit always counted attempts, not retakes; NULL alone now means unlimited.
    await queryRunner.query(`ALTER TABLE quizzes RENAME COLUMN max_retakes TO max_attempts`);
    await queryRunner.query(`UPDATE quizzes SET max_attempts = NULL WHERE max_attempts < 0`);

    // These two indexes are what make concurrent "start" requests safe.
    await queryRunner.query(`
      CREATE UNIQUE INDEX uq_quiz_attempts_number
      ON quiz_attempts (user_id, quiz_id, attempt_number)
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX uq_quiz_attempts_open
      ON quiz_attempts (user_id, quiz_id) WHERE status = 'in_progress'
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS uq_answers_attempt_question
      ON answers (attempt_id, question_id)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX uq_answers_attempt_question`);
    await queryRunner.query(`DROP INDEX uq_quiz_attempts_open`);
    await queryRunner.query(`DROP INDEX uq_quiz_attempts_number`);
    await queryRunner.query(`ALTER TABLE quizzes RENAME COLUMN max_attempts TO max_retakes`);
  }
}
