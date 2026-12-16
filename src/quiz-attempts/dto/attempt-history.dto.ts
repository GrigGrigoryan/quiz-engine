import { ApiProperty } from '@nestjs/swagger';
import { AttemptStatus } from '../enums/attempt-status.enum';

export class AttemptHistoryDto {
  @ApiProperty()
  attemptId!: string;

  @ApiProperty()
  quizId!: string;

  @ApiProperty()
  quizTitle!: string;

  @ApiProperty()
  attemptNumber!: number;

  @ApiProperty()
  score!: number;

  @ApiProperty()
  totalQuestions!: number;

  @ApiProperty({ enum: AttemptStatus })
  status!: AttemptStatus;

  @ApiProperty()
  startedAt!: Date;

  @ApiProperty()
  completedAt!: Date | null;
}
