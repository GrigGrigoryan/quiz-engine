import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { QuestionsService } from './questions.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { QuestionResponseDto } from './dto/question-response.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { UserContextService } from '../common/context/user-context.service';

@ApiTags('questions')
@Controller('quizzes/:quizId/questions')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class QuestionsController {
  constructor(
    private readonly questionsService: QuestionsService,
    private readonly userContextService: UserContextService,
  ) {}

  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Add a question to quiz (Admin only)' })
  @ApiResponse({ status: 201, description: 'Question created successfully', type: QuestionResponseDto })
  create(
    @Param('quizId') quizId: string,
    @Body() createQuestionDto: CreateQuestionDto,
  ): Promise<QuestionResponseDto> {
    return this.questionsService.create(quizId, createQuestionDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all questions for a quiz' })
  @ApiResponse({ status: 200, description: 'List of questions', type: [QuestionResponseDto] })
  findAll(@Param('quizId') quizId: string): Promise<QuestionResponseDto[]> {
    const role = this.userContextService.getUserRole();
    const includeCorrectAnswer = role !== UserRole.USER;

    return this.questionsService.findByQuizId(quizId, includeCorrectAnswer);
  }

  @Patch(':questionId')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update a question (Admin only)' })
  @ApiResponse({ status: 200, description: 'Question updated successfully', type: QuestionResponseDto })
  update(
    @Param('questionId') questionId: string,
    @Body() updateQuestionDto: UpdateQuestionDto,
  ): Promise<QuestionResponseDto> {
    return this.questionsService.update(questionId, updateQuestionDto);
  }

  @Delete(':questionId')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Delete a question (Admin only)' })
  @ApiResponse({ status: 200, description: 'Question deleted successfully' })
  remove(@Param('questionId') questionId: string): Promise<void> {
    return this.questionsService.remove(questionId);
  }
}
