import {BadRequestException, ForbiddenException, Injectable, NotFoundException,} from '@nestjs/common';
import {InjectDataSource, InjectRepository} from '@nestjs/typeorm';
import {DataSource, Repository} from 'typeorm';
import {QuizAttempt} from './entities/quiz-attempt.entity';
import {Answer} from './entities/answer.entity';
import {QuizAttemptSummaryView} from './views/quiz-attempt-summary.view';
import {SubmitAnswerDto} from './dto/submit-answer.dto';
import {AnswerResultDto, QuizResultDto} from './dto/quiz-result.dto';
import {AttemptHistoryDto} from './dto/attempt-history.dto';
import {QuizzesService} from '../quizzes/quizzes.service';
import {QuestionsService} from '../questions/questions.service';
import {MaterializedViewRefreshService} from '../database/materialized-view-refresh.service';
import {AttemptStatus} from './enums/attempt-status.enum';
import {UserContextService} from '../common/context/user-context.service';

@Injectable()
export class QuizAttemptsService {
  constructor(
    @InjectRepository(QuizAttempt)
    private readonly attemptRepository: Repository<QuizAttempt>,
    @InjectRepository(Answer)
    private readonly answerRepository: Repository<Answer>,
    @InjectRepository(QuizAttemptSummaryView)
    private readonly attemptSummaryView: Repository<QuizAttemptSummaryView>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly quizzesService: QuizzesService,
    private readonly questionsService: QuestionsService,
    private readonly viewRefreshService: MaterializedViewRefreshService,
    private readonly userContextService: UserContextService,
  ) {}

  async startQuiz(quizId: string): Promise<{ attemptId: string; message: string }> {
    const userId = this.userContextService.getUserId();

    // Wrap in transaction to prevent race conditions on retake limit check
    return await this.dataSource.transaction(async (manager) => {
      const attemptRepo = manager.getRepository(QuizAttempt);

      const quiz = await this.quizzesService.findOne(quizId, true);

      if (!quiz.isActive) {
        throw new BadRequestException('This quiz is not active');
      }

      // Check for in-progress attempts with row-level lock to prevent race conditions
      const inProgressAttempt = await attemptRepo.findOne({
        where: {
          userId,
          quizId,
          status: AttemptStatus.IN_PROGRESS,
        },
        lock: { mode: 'pessimistic_read' },
      });

      if (inProgressAttempt) {
        throw new BadRequestException('You already have an in-progress attempt for this quiz');
      }

      // Check retake limit with pessimistic lock to prevent concurrent attempts
      if (quiz.maxRetakes !== null && quiz.maxRetakes !== -1) {
        const completedAttemptsList = await attemptRepo
          .createQueryBuilder('qa')
          .where('qa.userId = :userId', { userId })
          .andWhere('qa.quizId = :quizId', { quizId })
          .andWhere('qa.status = :status', { status: AttemptStatus.COMPLETED })
          .setLock('pessimistic_read')
          .getMany();

        if (completedAttemptsList.length >= quiz.maxRetakes) {
          throw new BadRequestException(`Maximum retake limit (${quiz.maxRetakes}) reached for this quiz`);
        }
      }

      // Get questions count
      const questions = await this.questionsService.findByQuizId(quizId, false);

      if (questions.length === 0) {
        throw new BadRequestException('This quiz has no questions');
      }

      // Calculate attempt number with lock
      const allAttemptsList = await attemptRepo
        .createQueryBuilder('qa')
        .where('qa.userId = :userId', { userId })
        .andWhere('qa.quizId = :quizId', { quizId })
        .setLock('pessimistic_read')
        .getMany();

      const attempt = attemptRepo.create({
        userId,
        quizId,
        attemptNumber: allAttemptsList.length + 1,
        totalQuestions: questions.length,
        status: AttemptStatus.IN_PROGRESS,
        startedAt: new Date(),
      });

      const savedAttempt = await attemptRepo.save(attempt);

      return {
        attemptId: savedAttempt.id,
        message: 'Quiz attempt started successfully',
      };
    });
  }

  async submitAnswer(
    attemptId: string,
    submitAnswerDto: SubmitAnswerDto,
  ): Promise<{ message: string }> {
    const userId = this.userContextService.getUserId();

    // Wrap in transaction to prevent duplicate answer submissions
    return await this.dataSource.transaction(async (manager) => {
      const answerRepo = manager.getRepository(Answer);
      const attemptRepo = manager.getRepository(QuizAttempt);

      const attempt = await this.validateAttemptWithManager(attemptId, userId, attemptRepo);

      // Check if time limit exceeded
      await this.checkTimeLimit(attempt);

      // Check if answer already exists for this question with pessimistic lock
      const existingAnswer = await answerRepo.findOne({
        where: {
          attemptId,
          questionId: submitAnswerDto.questionId,
        },
        lock: { mode: 'pessimistic_read' },
      });

      // Get the question to verify correctness
      const question = await this.questionsService.findOne(submitAnswerDto.questionId);

      if (question.quizId !== attempt.quizId) {
        throw new BadRequestException('Question does not belong to this quiz');
      }

      if (submitAnswerDto.selectedOptionIndex >= question.options.length) {
        throw new BadRequestException('Selected option index is out of bounds');
      }

      if (existingAnswer) {
        // Allow changing answer before submission — update the existing record
        existingAnswer.selectedOptionIndex = submitAnswerDto.selectedOptionIndex;
        existingAnswer.isCorrect = submitAnswerDto.selectedOptionIndex === question.correctOptionIndex;
        existingAnswer.answeredAt = new Date();
        await answerRepo.save(existingAnswer);
      } else {
        const answer = answerRepo.create({
          attemptId,
          questionId: submitAnswerDto.questionId,
          selectedOptionIndex: submitAnswerDto.selectedOptionIndex,
          isCorrect: submitAnswerDto.selectedOptionIndex === question.correctOptionIndex,
          answeredAt: new Date(),
        });
        await answerRepo.save(answer);
      }

      // Refresh materialized views in background (don't await to avoid blocking)
      this.viewRefreshService.refreshAnswerDetail().catch(err =>
        console.error('Failed to refresh answer_detail view:', err)
      );

      return { message: 'Answer submitted successfully' };
    });
  }

  async submitQuiz(attemptId: string): Promise<QuizResultDto> {
    const userId = this.userContextService.getUserId();

    // Wrap in transaction
    return await this.dataSource.transaction(async (manager) => {
      const attemptRepo = manager.getRepository(QuizAttempt);

      const attempt = await this.validateAttemptWithManager(attemptId, userId, attemptRepo);

      // Check if already completed
      if (attempt.status !== AttemptStatus.IN_PROGRESS) {
        throw new BadRequestException('Quiz attempt is not in progress');
      }

      // Calculate score within the same transaction
      return this.calculateAndSaveScoreWithManager(attempt, manager);
    });
  }

  async getResult(attemptId: string): Promise<QuizResultDto> {
    const userId = this.userContextService.getUserId();
    const attempt = await this.attemptRepository.findOne({
      where: { id: attemptId },
      relations: ['quiz'],
    });

    if (!attempt) {
      throw new NotFoundException('Quiz attempt not found');
    }

    if (attempt.userId !== userId) {
      throw new ForbiddenException('You do not have access to this quiz attempt');
    }

    // If the quiz is in progress, check time limit and potentially auto-submit
    if (attempt.status === AttemptStatus.IN_PROGRESS) {
      try {
        await this.checkTimeLimit(attempt);
      } catch (error) {
        // Time limit exceeded - quiz was auto-submitted
        // Re-fetch to get updated status and score
        const updatedAttempt = await this.attemptRepository.findOne({
          where: { id: attemptId },
          relations: ['quiz'],
        });
        return this.buildResultDto(updatedAttempt);
      }
      // Still in progress - return partial results with submitted answers
      return this.buildResultDto(attempt);
    }

    // If already completed or expired, just build the DTO
    return this.buildResultDto(attempt);
  }

  async getHistory(quizId?: string): Promise<AttemptHistoryDto[]> {
    const userId = this.userContextService.getUserId();
    const where: any = { userId };

    if (quizId) {
      where.quizId = quizId;
    }

    // Refresh materialized view to ensure latest data
    await this.viewRefreshService.refreshQuizAttemptSummary();

    // Use materialized view for optimized read performance
    const summaries = await this.attemptSummaryView.find({
      where,
      order: { startedAt: 'DESC' },
    });

    return summaries.map(summary => ({
      attemptId: summary.attemptId,
      quizId: summary.quizId,
      quizTitle: summary.quizTitle,
      attemptNumber: summary.attemptNumber,
      score: summary.score ? Number(summary.score) : 0,
      totalQuestions: summary.totalQuestions,
      status: summary.status,
      startedAt: summary.startedAt,
      completedAt: summary.completedAt,
    }));
  }

  private async validateAttempt(attemptId: string, userId: string): Promise<QuizAttempt> {
    const attempt = await this.attemptRepository.findOne({
      where: { id: attemptId },
      relations: ['quiz'],
    });

    if (!attempt) {
      throw new NotFoundException('Quiz attempt not found');
    }

    if (attempt.userId !== userId) {
      throw new ForbiddenException('You do not have access to this quiz attempt');
    }

    if (attempt.status !== AttemptStatus.IN_PROGRESS) {
      throw new BadRequestException('Quiz attempt is not in progress');
    }

    return attempt;
  }

  private async validateAttemptWithManager(
    attemptId: string,
    userId: string,
    attemptRepo: Repository<QuizAttempt>,
  ): Promise<QuizAttempt> {
    const attempt = await attemptRepo.findOne({
      where: { id: attemptId },
      relations: ['quiz'],
    });

    if (!attempt) {
      throw new NotFoundException('Quiz attempt not found');
    }

    if (attempt.userId !== userId) {
      throw new ForbiddenException('You do not have access to this quiz attempt');
    }

    if (attempt.status !== AttemptStatus.IN_PROGRESS) {
      throw new BadRequestException('Quiz attempt is not in progress');
    }

    return attempt;
  }

  private async checkTimeLimit(attempt: QuizAttempt): Promise<void> {
    if (!attempt.quiz.timeLimit) {
      return;
    }

    const now = new Date();
    const expiresAt = new Date(attempt.startedAt.getTime() + attempt.quiz.timeLimit * 60 * 1000);

    if (now > expiresAt) {
      // Time limit exceeded, auto-submit
      await this.calculateAndSaveScore(attempt, AttemptStatus.EXPIRED);
      throw new BadRequestException('Time limit exceeded. Quiz has been auto-submitted.');
    }
  }

  private async calculateAndSaveScore(
    attempt: QuizAttempt,
    status: AttemptStatus = AttemptStatus.COMPLETED,
  ): Promise<QuizResultDto> {
    // Wrap in transaction to ensure atomic score calculation and status update
    return await this.dataSource.transaction(async (manager) => {
      return this.calculateAndSaveScoreWithManager(attempt, manager, status);
    });
  }

  private async calculateAndSaveScoreWithManager(
    attempt: QuizAttempt,
    manager: any,
    status: AttemptStatus = AttemptStatus.COMPLETED,
  ): Promise<QuizResultDto> {
    const attemptRepo = manager.getRepository(QuizAttempt);
    const answerRepo = manager.getRepository(Answer);

    // Lock the attempt row to prevent concurrent score calculations
    const lockedAttempt = await attemptRepo
      .createQueryBuilder('attempt')
      .innerJoinAndSelect('attempt.quiz', 'quiz')
      .where('attempt.id = :id', { id: attempt.id })
      .setLock('pessimistic_write')
      .getOne();

    if (!lockedAttempt) {
      throw new NotFoundException('Quiz attempt not found');
    }

    // Get all answers with question data
    const answers = await answerRepo.find({
      where: { attemptId: attempt.id },
      relations: ['question'],
    });

    // Calculate totalQuestions from quiz
    const questions = await this.questionsService.findByQuizId(attempt.quizId, false);
    const totalQuestions = questions.length;

    // Calculate correct answers by comparing with question's correctOptionIndex
    const correctAnswers = answers.filter(
        (answer: { question: { correctOptionIndex: any; }; selectedOptionIndex: any; }) => answer.question.correctOptionIndex === answer.selectedOptionIndex,
    ).length;
	
  lockedAttempt.score = totalQuestions > 0 ? (correctAnswers / totalQuestions) * 100 : 0;
    lockedAttempt.status = status;
    lockedAttempt.completedAt = new Date();

    await attemptRepo.save(lockedAttempt);

    // Refresh materialized views in background (don't await to avoid blocking)
    this.viewRefreshService.refreshQuizAttemptSummary().catch(err =>
      console.error('Failed to refresh quiz_attempt_summary view:', err)
    );

    return this.buildResultDto(lockedAttempt);
  }

  private async buildResultDto(attempt: QuizAttempt): Promise<QuizResultDto> {
    // Fetch answers with question details directly for freshness
    const answers = await this.answerRepository.find({
      where: { attemptId: attempt.id },
      relations: ['question'],
    });

    // Sort by question order
    answers.sort((a, b) => a.question.order - b.question.order);

    // Get total questions for the quiz
    const questions = await this.questionsService.findByQuizId(attempt.quizId, false);
    const totalQuestions = questions.length;

    // Map to DTO format
    const answerResults: AnswerResultDto[] = answers.map(answer => ({
      questionId: answer.questionId,
      questionText: answer.question.questionText,
      questionTextRu: answer.question.questionTextRu ?? null,
      selectedOptionIndex: answer.selectedOptionIndex,
      correctOptionIndex: answer.question.correctOptionIndex,
      isCorrect: answer.question.correctOptionIndex === answer.selectedOptionIndex,
    }));

    return {
      attemptId: attempt.id,
      quizId: attempt.quizId,
      quizTitle: attempt.quiz.title,
      attemptNumber: attempt.attemptNumber,
      score: attempt.score ? Number(attempt.score) : 0,
      totalQuestions,
      status: attempt.status,
      startedAt: attempt.startedAt,
      completedAt: attempt.completedAt,
      answers: answerResults,
    };
  }
}
