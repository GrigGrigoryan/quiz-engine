import { IsString, IsNumber, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SubmitAnswerDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsString()
  questionId: string;

  @ApiProperty({ example: 1, description: 'Index of the selected option (0-based)' })
  @IsNumber()
  @Min(0)
  selectedOptionIndex: number;
}
