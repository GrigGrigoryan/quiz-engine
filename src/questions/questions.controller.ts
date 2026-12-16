import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { CreateQuestionDto } from './dto/create-question.dto';
import { QuestionResponseDto } from './dto/question-response.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { QuestionsService } from './questions.service';

@ApiTags('questions')
@Controller('quizzes/:quizId/questions')
@ApiBearerAuth()
export class QuestionsController {
  constructor(private readonly questionsService: QuestionsService) {}

  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Add a question (admin)' })
  @ApiResponse({ status: 201, type: QuestionResponseDto })
  create(
    @Param('quizId', ParseUUIDPipe) quizId: string,
    @Body() dto: CreateQuestionDto,
  ): Promise<QuestionResponseDto> {
    return this.questionsService.create(quizId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List the questions of a quiz' })
  @ApiResponse({ status: 200, type: [QuestionResponseDto] })
  findAll(
    @CurrentUser() user: AuthUser,
    @Param('quizId', ParseUUIDPipe) quizId: string,
  ): Promise<QuestionResponseDto[]> {
    return this.questionsService.findForUser(quizId, user);
  }

  @Patch(':questionId')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update a question (admin)' })
  @ApiResponse({ status: 200, type: QuestionResponseDto })
  update(
    @Param('quizId', ParseUUIDPipe) quizId: string,
    @Param('questionId', ParseUUIDPipe) questionId: string,
    @Body() dto: UpdateQuestionDto,
  ): Promise<QuestionResponseDto> {
    return this.questionsService.update(quizId, questionId, dto);
  }

  @Delete(':questionId')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Delete a question (admin)' })
  @ApiResponse({ status: 200 })
  remove(
    @Param('quizId', ParseUUIDPipe) quizId: string,
    @Param('questionId', ParseUUIDPipe) questionId: string,
  ): Promise<void> {
    return this.questionsService.remove(quizId, questionId);
  }
}
