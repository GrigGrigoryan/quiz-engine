import { Entity, Column, ManyToOne, JoinColumn, VersionColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { BaseEntity } from '../../common/entities/base.entity';

@Entity('quizzes')
export class Quiz extends BaseEntity {
  @VersionColumn()
  version!: number;

  @Column()
  title!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({ name: 'time_limit', type: 'integer', nullable: true })
  timeLimit!: number | null;

  @Column({ name: 'is_active', default: true })
  isActive!: boolean;

  @Column({ name: 'max_attempts', type: 'integer', nullable: true })
  maxAttempts!: number | null;

  @Column({ name: 'title_ru', type: 'varchar', nullable: true })
  titleRu!: string | null;

  @Column({ name: 'description_ru', type: 'text', nullable: true })
  descriptionRu!: string | null;

  @Column({ name: 'created_by' })
  createdBy!: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'created_by' })
  creator!: User;
}
