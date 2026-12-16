import { IsString, IsNumber, IsBoolean, IsOptional, MinLength, Min, ValidateIf } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateQuizDto {
  @ApiProperty({ example: 'JavaScript Basics Quiz', minLength: 3 })
  @IsString()
  @MinLength(3)
  title: string;

  @ApiProperty({ example: 'Test your knowledge of JavaScript fundamentals', minLength: 10 })
  @IsString()
  @MinLength(10)
  description: string;

  @ApiPropertyOptional({ example: 30, description: 'Time limit in minutes, null for no limit' })
  @IsOptional()
  @ValidateIf((o) => o.timeLimit !== null)
  @IsNumber()
  @Min(1)
  timeLimit?: number | null;

  @ApiPropertyOptional({ example: true, default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ example: 3, description: 'Maximum retakes allowed, -1 for unlimited, null for no retakes' })
  @IsOptional()
  @IsNumber()
  @Min(-1)
  maxRetakes?: number;
}
