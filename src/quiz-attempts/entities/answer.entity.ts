import { Entity, Column, ManyToOne, JoinColumn, Unique } from 'typeorm';
import { QuizAttempt } from './quiz-attempt.entity';
import { Question } from '../../questions/entities/question.entity';
import { BaseEntity } from '../../common/entities/base.entity';

@Entity('answers')
@Unique('UQ_attempt_question', ['attemptId', 'questionId'])
export class Answer extends BaseEntity {
  @Column({ name: 'attempt_id' })
  attemptId!: string;

  @ManyToOne(() => QuizAttempt)
  @JoinColumn({ name: 'attempt_id' })
  attempt!: QuizAttempt;

  @Column({ name: 'question_id' })
  questionId!: string;

  @ManyToOne(() => Question)
  @JoinColumn({ name: 'question_id' })
  question!: Question;

  @Column({ name: 'selected_option_index' })
  selectedOptionIndex!: number;

  @Column({ name: 'is_correct' })
  isCorrect!: boolean;

  @Column({ name: 'answered_at' })
  answeredAt!: Date;
}
