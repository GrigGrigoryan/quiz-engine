import { IsString, IsArray, IsNumber, ArrayMinSize, Min, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { IsCorrectOptionIndex } from '../../common/validators/is-correct-option-index.validator';

export class CreateQuestionDto {
  @ApiProperty({ example: 'What is the output of 0.1 + 0.2 in JavaScript?' })
  @IsString()
  questionText!: string;

  @ApiProperty({ example: ['3', '4', '22', 'None of them are correct'], minItems: 2 })
  @IsArray()
  @ArrayMinSize(2)
  @IsString({ each: true })
  options!: string[];

  @ApiProperty({
    example: 1,
    description: 'Index of the correct option (0-based, must be less than options.length)',
  })
  @IsNumber()
  @Min(0)
  @IsCorrectOptionIndex()
  correctOptionIndex!: number;

  @ApiProperty({ example: 1, description: 'Order of the question in the quiz', required: false })
  @IsOptional()
  @IsNumber()
  @Min(1)
  order?: number;
}
