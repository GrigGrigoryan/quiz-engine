import { ViewEntity, ViewColumn } from 'typeorm';

@ViewEntity({
  name: 'answer_detail',
  materialized: true,
  expression: `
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
      JOIN questions q ON a.question_id = q.id
  `,
})
export class AnswerDetailView {
  @ViewColumn({ name: 'answer_id' })
  answerId: string;

  @ViewColumn({ name: 'attempt_id' })
  attemptId: string;

  @ViewColumn({ name: 'question_id' })
  questionId: string;

  @ViewColumn({ name: 'selected_option_index' })
  selectedOptionIndex: number;

  @ViewColumn({ name: 'answered_at' })
  answeredAt: Date;

  @ViewColumn({ name: 'created_at' })
  createdAt: Date;

  @ViewColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ViewColumn({ name: 'question_text' })
  questionText: string;

  @ViewColumn()
  options: string[];

  @ViewColumn({ name: 'correct_option_index' })
  correctOptionIndex: number;

  @ViewColumn({ name: 'question_order' })
  questionOrder: number;

  @ViewColumn({ name: 'is_correct' })
  isCorrect: boolean;
}
