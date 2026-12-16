import { Entity, Column, ManyToOne, JoinColumn, VersionColumn } from 'typeorm';
import { Quiz } from '../../quizzes/entities/quiz.entity';
import { BaseEntity } from '../../common/entities/base.entity';

@Entity('questions')
export class Question extends BaseEntity {
  @VersionColumn()
  version!: number;

  @Column({ name: 'quiz_id' })
  quizId!: string;

  @ManyToOne(() => Quiz)
  @JoinColumn({ name: 'quiz_id' })
  quiz!: Quiz;

  @Column({ name: 'question_text', type: 'text' })
  questionText!: string;

  @Column({ type: 'json' })
  options!: string[];

  @Column({ name: 'correct_option_index' })
  correctOptionIndex!: number;

  @Column()
  order!: number;

  @Column({ name: 'question_text_ru', type: 'text', nullable: true })
  questionTextRu!: string | null;

  @Column({ name: 'options_ru', type: 'json', nullable: true })
  optionsRu!: string[] | null;
}
