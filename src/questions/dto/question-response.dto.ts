import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class QuestionResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  quizId!: string;

  @ApiProperty()
  questionText!: string;

  @ApiProperty()
  options!: string[];

  @ApiPropertyOptional({ description: 'Only included for admin users' })
  correctOptionIndex?: number;

  @ApiProperty()
  order!: number;

  @ApiPropertyOptional()
  questionTextRu?: string | null;

  @ApiPropertyOptional()
  optionsRu?: string[] | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
