import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1700000000001 implements MigrationInterface {
  name = 'InitialSchema1700000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create users table
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "email" character varying NOT NULL,
        "password" character varying NOT NULL,
        "role" character varying NOT NULL DEFAULT 'user',
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_users_email" UNIQUE ("email"),
        CONSTRAINT "PK_users" PRIMARY KEY ("id")
      )
    `);

    // Create quizzes table
    await queryRunner.query(`
      CREATE TABLE "quizzes" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "title" character varying NOT NULL,
        "description" text NOT NULL,
        "time_limit" integer,
        "is_active" boolean NOT NULL DEFAULT true,
        "max_retakes" integer,
        "created_by" uuid NOT NULL,
        "version" integer NOT NULL DEFAULT 1,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_quizzes" PRIMARY KEY ("id")
      )
    `);

    // Create questions table
    await queryRunner.query(`
      CREATE TABLE "questions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "question_text" text NOT NULL,
        "options" jsonb NOT NULL,
        "correct_option_index" integer NOT NULL,
        "order" integer NOT NULL,
        "quiz_id" uuid NOT NULL,
        "version" integer NOT NULL DEFAULT 1,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_questions" PRIMARY KEY ("id")
      )
    `);

    // Create quiz_attempts table
    await queryRunner.query(`
      CREATE TABLE "quiz_attempts" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "attempt_number" integer NOT NULL,
        "started_at" TIMESTAMP NOT NULL DEFAULT now(),
        "completed_at" TIMESTAMP,
        "score" numeric(5,2),
        "total_questions" integer NOT NULL,
        "status" character varying NOT NULL DEFAULT 'in_progress',
        "user_id" uuid NOT NULL,
        "quiz_id" uuid NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_quiz_attempts" PRIMARY KEY ("id")
      )
    `);

    // Create answers table
    await queryRunner.query(`
      CREATE TABLE "answers" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "selected_option_index" integer NOT NULL,
        "is_correct" boolean NOT NULL,
        "answered_at" TIMESTAMP NOT NULL DEFAULT now(),
        "attempt_id" uuid NOT NULL,
        "question_id" uuid NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_answers" PRIMARY KEY ("id")
      )
    `);

    // Add foreign key constraints
    await queryRunner.query(`
      ALTER TABLE "quizzes"
      ADD CONSTRAINT "FK_quizzes_created_by"
      FOREIGN KEY ("created_by")
      REFERENCES "users"("id")
      ON DELETE CASCADE
      ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "questions"
      ADD CONSTRAINT "FK_questions_quiz_id"
      FOREIGN KEY ("quiz_id")
      REFERENCES "quizzes"("id")
      ON DELETE CASCADE
      ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "quiz_attempts"
      ADD CONSTRAINT "FK_quiz_attempts_user_id"
      FOREIGN KEY ("user_id")
      REFERENCES "users"("id")
      ON DELETE CASCADE
      ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "quiz_attempts"
      ADD CONSTRAINT "FK_quiz_attempts_quiz_id"
      FOREIGN KEY ("quiz_id")
      REFERENCES "quizzes"("id")
      ON DELETE CASCADE
      ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "answers"
      ADD CONSTRAINT "FK_answers_attempt_id"
      FOREIGN KEY ("attempt_id")
      REFERENCES "quiz_attempts"("id")
      ON DELETE CASCADE
      ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "answers"
      ADD CONSTRAINT "FK_answers_question_id"
      FOREIGN KEY ("question_id")
      REFERENCES "questions"("id")
      ON DELETE CASCADE
      ON UPDATE NO ACTION
    `);

    // Create indexes
    await queryRunner.query(`
      CREATE INDEX "IDX_users_email" ON "users" ("email")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_quizzes_is_active" ON "quizzes" ("is_active")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_quizzes_created_by" ON "quizzes" ("created_by")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_questions_quiz_id" ON "questions" ("quiz_id")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_quiz_attempts_user_id" ON "quiz_attempts" ("user_id")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_quiz_attempts_quiz_id" ON "quiz_attempts" ("quiz_id")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_quiz_attempts_status" ON "quiz_attempts" ("status")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_answers_attempt_id" ON "answers" ("attempt_id")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_answers_question_id" ON "answers" ("question_id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop tables in reverse order (to handle foreign key constraints)
    await queryRunner.query(`DROP TABLE IF EXISTS "answers" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "quiz_attempts" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "questions" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "quizzes" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "users" CASCADE`);
  }
}
