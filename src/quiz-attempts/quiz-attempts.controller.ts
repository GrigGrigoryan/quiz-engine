import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { AttemptHistoryDto } from './dto/attempt-history.dto';
import { QuizResultDto } from './dto/quiz-result.dto';
import { SubmitAnswerDto } from './dto/submit-answer.dto';
import { QuizAttemptsService } from './quiz-attempts.service';

@ApiTags('quiz-attempts')
@Controller('quiz-attempts')
@ApiBearerAuth()
export class QuizAttemptsController {
  constructor(private readonly quizAttemptsService: QuizAttemptsService) {}

  @Post('start/:quizId')
  @ApiOperation({ summary: 'Start a new quiz attempt' })
  @ApiResponse({ status: 201, description: 'Quiz attempt started' })
  @ApiResponse({ status: 400, description: 'Already in progress, or no attempts left' })
  @ApiResponse({ status: 409, description: 'Lost a race with a concurrent start' })
  startQuiz(@CurrentUser() user: AuthUser, @Param('quizId', ParseUUIDPipe) quizId: string) {
    return this.quizAttemptsService.startQuiz(user.userId, quizId);
  }

  @Post(':attemptId/answers')
  @ApiOperation({ summary: 'Answer a question, or change an earlier answer' })
  @ApiResponse({ status: 201, description: 'Answer saved' })
  @ApiResponse({ status: 400, description: 'Invalid question, or the time limit has passed' })
  submitAnswer(
    @CurrentUser() user: AuthUser,
    @Param('attemptId', ParseUUIDPipe) attemptId: string,
    @Body() dto: SubmitAnswerDto,
  ) {
    return this.quizAttemptsService.submitAnswer(user.userId, attemptId, dto);
  }

  @Post(':attemptId/submit')
  @ApiOperation({ summary: 'Submit the attempt and get the result' })
  @ApiResponse({
    status: 201,
    description: 'Graded; status is `expired` if late',
    type: QuizResultDto,
  })
  @ApiResponse({ status: 400, description: 'Attempt is not in progress' })
  submitQuiz(
    @CurrentUser() user: AuthUser,
    @Param('attemptId', ParseUUIDPipe) attemptId: string,
  ): Promise<QuizResultDto> {
    return this.quizAttemptsService.submitQuiz(user.userId, attemptId);
  }

  @Get(':attemptId/result')
  @ApiOperation({ summary: 'Get an attempt; correct answers appear once it is closed' })
  @ApiResponse({ status: 200, type: QuizResultDto })
  @ApiResponse({ status: 404, description: 'Attempt not found' })
  getResult(
    @CurrentUser() user: AuthUser,
    @Param('attemptId', ParseUUIDPipe) attemptId: string,
  ): Promise<QuizResultDto> {
    return this.quizAttemptsService.getResult(user.userId, attemptId);
  }

  @Get('history')
  @ApiOperation({ summary: 'List your attempts' })
  @ApiQuery({ name: 'quizId', required: false })
  @ApiResponse({ status: 200, type: [AttemptHistoryDto] })
  getHistory(
    @CurrentUser() user: AuthUser,
    @Query('quizId', new ParseUUIDPipe({ optional: true })) quizId?: string,
  ): Promise<AttemptHistoryDto[]> {
    return this.quizAttemptsService.getHistory(user.userId, quizId);
  }
}
