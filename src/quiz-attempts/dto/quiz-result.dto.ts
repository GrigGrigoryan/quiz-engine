import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AttemptStatus } from '../enums/attempt-status.enum';

export class AnswerResultDto {
  @ApiProperty()
  questionId!: string;

  @ApiProperty()
  questionText!: string;

  @ApiProperty()
  questionTextRu!: string | null;

  @ApiProperty()
  selectedOptionIndex!: number;

  @ApiPropertyOptional({ description: 'Absent while the attempt is open' })
  correctOptionIndex?: number;

  @ApiPropertyOptional({ description: 'Absent while the attempt is open' })
  isCorrect?: boolean;
}

export class QuizResultDto {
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

  @ApiProperty({ type: [AnswerResultDto] })
  answers!: AnswerResultDto[];
}
