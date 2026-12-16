import { IsString, IsNumber, IsInt, IsBoolean, IsOptional, MinLength, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateQuizDto {
  @ApiProperty({ example: 'JavaScript Basics Quiz', minLength: 3 })
  @IsString()
  @MinLength(3)
  title!: string;

  @ApiProperty({ example: 'Test your knowledge of JavaScript fundamentals', minLength: 10 })
  @IsString()
  @MinLength(10)
  description!: string;

  @ApiPropertyOptional({ example: 30, description: 'Time limit in minutes, null for no limit' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  timeLimit?: number | null;

  @ApiPropertyOptional({ example: true, default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ example: 3, description: 'Attempts per user; null for unlimited' })
  @IsOptional()
  @IsInt()
  @Min(1)
  maxAttempts?: number | null;
}
