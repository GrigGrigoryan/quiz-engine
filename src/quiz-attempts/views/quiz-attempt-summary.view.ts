import { ViewEntity, ViewColumn } from 'typeorm';
import { AttemptStatus } from '../enums/attempt-status.enum';

@ViewEntity({
  name: 'quiz_attempt_summary',
  materialized: true,
  expression: `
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
      JOIN quizzes q ON qa.quiz_id = q.id
  `,
})
export class QuizAttemptSummaryView {
  @ViewColumn({ name: 'attempt_id' })
  attemptId!: string;

  @ViewColumn({ name: 'user_id' })
  userId!: string;

  @ViewColumn({ name: 'quiz_id' })
  quizId!: string;

  @ViewColumn({ name: 'attempt_number' })
  attemptNumber!: number;

  @ViewColumn({ name: 'started_at' })
  startedAt!: Date;

  @ViewColumn({ name: 'completed_at' })
  completedAt!: Date;

  @ViewColumn()
  score!: number;

  @ViewColumn()
  status!: AttemptStatus;

  @ViewColumn({ name: 'created_at' })
  createdAt!: Date;

  @ViewColumn({ name: 'updated_at' })
  updatedAt!: Date;

  @ViewColumn({ name: 'quiz_title' })
  quizTitle!: string;

  @ViewColumn({ name: 'quiz_description' })
  quizDescription!: string;

  @ViewColumn({ name: 'quiz_time_limit' })
  quizTimeLimit!: number;

  @ViewColumn({ name: 'total_questions' })
  totalQuestions!: number;

  @ViewColumn({ name: 'answered_questions' })
  answeredQuestions!: number;

  @ViewColumn({ name: 'correct_answers' })
  correctAnswers!: number;
}
