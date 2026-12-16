import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Quiz } from '../../quizzes/entities/quiz.entity';
import { AttemptStatus } from '../enums/attempt-status.enum';
import { BaseEntity } from '../../common/entities/base.entity';

@Entity('quiz_attempts')
export class QuizAttempt extends BaseEntity {
  @Column({ name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ name: 'quiz_id' })
  quizId!: string;

  @ManyToOne(() => Quiz)
  @JoinColumn({ name: 'quiz_id' })
  quiz!: Quiz;

  @Column({ name: 'attempt_number' })
  attemptNumber!: number;

  @Column({ type: 'timestamp with time zone', name: 'started_at' })
  startedAt!: Date;

  @Column({ name: 'completed_at', nullable: true, type: 'timestamp with time zone' })
  completedAt!: Date | null;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  score!: number | null;

  @Column({ name: 'total_questions' })
  totalQuestions!: number;

  @Column({
    type: 'enum',
    enum: AttemptStatus,
    default: AttemptStatus.IN_PROGRESS,
  })
  status!: AttemptStatus;
}
