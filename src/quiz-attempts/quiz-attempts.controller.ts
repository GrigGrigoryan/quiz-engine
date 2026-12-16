import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { QuizAttemptsService } from './quiz-attempts.service';
import { SubmitAnswerDto } from './dto/submit-answer.dto';
import { QuizResultDto } from './dto/quiz-result.dto';
import { AttemptHistoryDto } from './dto/attempt-history.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';

@ApiTags('quiz-attempts')
@Controller('quiz-attempts')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class QuizAttemptsController {
  constructor(private readonly quizAttemptsService: QuizAttemptsService) {}

  @Post('start/:quizId')
  @ApiOperation({ summary: 'Start a new quiz attempt' })
  @ApiResponse({ status: 201, description: 'Quiz attempt started successfully' })
  @ApiResponse({ status: 400, description: 'Bad request (already in progress, max retakes reached, etc.)' })
  startQuiz(@Param('quizId') quizId: string): Promise<{ attemptId: string; message: string }> {
    return this.quizAttemptsService.startQuiz(quizId);
  }

  @Post(':attemptId/answers')
  @ApiOperation({ summary: 'Submit an answer for a question' })
  @ApiResponse({ status: 201, description: 'Answer submitted successfully' })
  @ApiResponse({ status: 400, description: 'Bad request (invalid question, already answered, etc.)' })
  submitAnswer(
    @Param('attemptId') attemptId: string,
    @Body() submitAnswerDto: SubmitAnswerDto,
  ): Promise<{ message: string }> {
    return this.quizAttemptsService.submitAnswer(attemptId, submitAnswerDto);
  }

  @Post(':attemptId/submit')
  @ApiOperation({ summary: 'Submit the entire quiz and get results' })
  @ApiResponse({ status: 200, description: 'Quiz submitted successfully', type: QuizResultDto })
  @ApiResponse({ status: 400, description: 'Bad request (quiz not in progress, etc.)' })
  submitQuiz(@Param('attemptId') attemptId: string): Promise<QuizResultDto> {
    return this.quizAttemptsService.submitQuiz(attemptId);
  }

  @Get(':attemptId/result')
  @ApiOperation({ summary: 'Get quiz result for a completed attempt' })
  @ApiResponse({ status: 200, description: 'Quiz result retrieved', type: QuizResultDto })
  @ApiResponse({ status: 400, description: 'Quiz is still in progress' })
  @ApiResponse({ status: 404, description: 'Attempt not found' })
  getResult(@Param('attemptId') attemptId: string): Promise<QuizResultDto> {
    return this.quizAttemptsService.getResult(attemptId);
  }

  @Get('history')
  @ApiOperation({ summary: 'Get user quiz attempt history' })
  @ApiQuery({ name: 'quizId', required: false, description: 'Filter by quiz ID' })
  @ApiResponse({ status: 200, description: 'Quiz attempt history retrieved', type: [AttemptHistoryDto] })
  getHistory(@Query('quizId') quizId?: string): Promise<AttemptHistoryDto[]> {
    return this.quizAttemptsService.getHistory(quizId);
  }
}
