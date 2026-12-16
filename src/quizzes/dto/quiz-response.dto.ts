import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class QuizResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiPropertyOptional()
  titleRu?: string | null;

  @ApiProperty()
  description!: string;

  @ApiPropertyOptional()
  descriptionRu?: string | null;

  @ApiPropertyOptional()
  timeLimit!: number | null;

  @ApiProperty()
  isActive!: boolean;

  @ApiPropertyOptional()
  maxAttempts!: number | null;

  @ApiProperty()
  createdBy!: string;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
