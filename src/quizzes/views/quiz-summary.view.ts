import { ViewEntity, ViewColumn } from 'typeorm';

@ViewEntity({
  name: 'quiz_summary',
  materialized: true,
  expression: `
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
      FROM quizzes q
  `,
})
export class QuizSummaryView {
  @ViewColumn({ name: 'quiz_id' })
  quizId: string;

  @ViewColumn()
  title: string;

  @ViewColumn()
  description: string;

  @ViewColumn({ name: 'time_limit' })
  timeLimit: number;

  @ViewColumn({ name: 'is_active' })
  isActive: boolean;

  @ViewColumn({ name: 'max_retakes' })
  maxRetakes: number;

  @ViewColumn({ name: 'created_by' })
  createdBy: string;

  @ViewColumn({ name: 'created_at' })
  createdAt: Date;

  @ViewColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ViewColumn({ name: 'total_questions' })
  totalQuestions: number;

  @ViewColumn({ name: 'total_attempts' })
  totalAttempts: number;

  @ViewColumn({ name: 'average_score' })
  averageScore: number;
}
