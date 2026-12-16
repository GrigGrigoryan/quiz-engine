import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateMaterializedViews1700000000002 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create materialized view for quiz attempt summaries
    // This denormalizes quiz attempts with calculated fields for fast reads
    await queryRunner.query(`
      CREATE MATERIALIZED VIEW IF NOT EXISTS quiz_attempt_summary AS
      SELECT
        qa.id as attempt_id,
        qa.user_id,
        qa.quiz_id,
        qa.attempt_number,
        qa.started_at,
        qa.completed_at,
        qa.score,
        qa.status,
        qa.created_at,
        qa.updated_at,
        q.title as quiz_title,
        q.description as quiz_description,
        q.time_limit as quiz_time_limit,
        -- Calculate total questions from questions table
        (SELECT COUNT(*) FROM questions WHERE quiz_id = qa.quiz_id) as total_questions,
        -- Calculate answered questions count
        (SELECT COUNT(*) FROM answers WHERE attempt_id = qa.id) as answered_questions,
        -- Calculate correct answers count
        (SELECT COUNT(*)
         FROM answers a
         JOIN questions qst ON a.question_id = qst.id
         WHERE a.attempt_id = qa.id
         AND a.selected_option_index = qst.correct_option_index
        ) as correct_answers
      FROM quiz_attempts qa
      JOIN quizzes q ON qa.quiz_id = q.id;
    `);

    // Create unique index on attempt_id for faster lookups
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_quiz_attempt_summary_attempt_id
      ON quiz_attempt_summary (attempt_id);
    `);

    // Create index on user_id for user history queries
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_quiz_attempt_summary_user_id
      ON quiz_attempt_summary (user_id);
    `);

    // Create index on quiz_id for quiz-specific history
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_quiz_attempt_summary_quiz_id
      ON quiz_attempt_summary (quiz_id);
    `);

    // Create materialized view for quiz summaries
    // This denormalizes quizzes with question counts for fast listing
    await queryRunner.query(`
      CREATE MATERIALIZED VIEW IF NOT EXISTS quiz_summary AS
      SELECT
        q.id as quiz_id,
        q.title,
        q.description,
        q.time_limit,
        q.is_active,
        q.max_retakes,
        q.created_by,
        q.created_at,
        q.updated_at,
        -- Calculate total questions
        (SELECT COUNT(*) FROM questions WHERE quiz_id = q.id) as total_questions,
        -- Calculate total attempts
        (SELECT COUNT(*) FROM quiz_attempts WHERE quiz_id = q.id) as total_attempts,
        -- Calculate average score
        (SELECT AVG(score) FROM quiz_attempts WHERE quiz_id = q.id AND status = 'completed') as average_score
      FROM quizzes q;
    `);

    // Create unique index on quiz_id for faster lookups
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_quiz_summary_quiz_id
      ON quiz_summary (quiz_id);
    `);

    // Create index on is_active for filtering active quizzes
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_quiz_summary_is_active
      ON quiz_summary (is_active);
    `);

    // Create materialized view for answer details
    // This denormalizes answers with question data and correctness calculation
    await queryRunner.query(`
      CREATE MATERIALIZED VIEW IF NOT EXISTS answer_detail AS
      SELECT
        a.id as answer_id,
        a.attempt_id,
        a.question_id,
        a.selected_option_index,
        a.answered_at,
        a.created_at,
        a.updated_at,
        q.question_text,
        q.options,
        q.correct_option_index,
        q.order as question_order,
        -- Calculate if answer is correct
        (a.selected_option_index = q.correct_option_index) as is_correct
      FROM answers a
      JOIN questions q ON a.question_id = q.id;
    `);

    // Create unique index on answer_id
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_answer_detail_answer_id
      ON answer_detail (answer_id);
    `);

    // Create index on attempt_id for fetching all answers of an attempt
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_answer_detail_attempt_id
      ON answer_detail (attempt_id);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop materialized views in reverse order
    await queryRunner.query(`DROP MATERIALIZED VIEW IF EXISTS answer_detail CASCADE;`);
    await queryRunner.query(`DROP MATERIALIZED VIEW IF EXISTS quiz_summary CASCADE;`);
    await queryRunner.query(`DROP MATERIALIZED VIEW IF EXISTS quiz_attempt_summary CASCADE;`);
  }
}
