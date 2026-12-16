import { Entity, Column, ManyToOne, JoinColumn, VersionColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { BaseEntity } from '../../common/entities/base.entity';

@Entity('quizzes')
export class Quiz extends BaseEntity {
  @VersionColumn()
  version: number;
  
  @Column()
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ name: 'time_limit', nullable: true })
  timeLimit: number;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'max_retakes', nullable: true })
  maxRetakes: number;

  @Column({ name: 'title_ru', nullable: true })
  titleRu: string | null;

  @Column({ name: 'description_ru', type: 'text', nullable: true })
  descriptionRu: string | null;

  @Column({ name: 'created_by' })
  createdBy: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'created_by' })
  creator: User;
}
