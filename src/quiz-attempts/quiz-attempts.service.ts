import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, FindOptionsWhere, QueryFailedError, Repository } from 'typeorm';
import { QuestionsService } from '../questions/questions.service';
import { QuizzesService } from '../quizzes/quizzes.service';
import { deadlineOf, hasAttemptsLeft, isOverdue, scoreOf } from './attempt-rules';
import { AttemptHistoryDto } from './dto/attempt-history.dto';
import { QuizResultDto } from './dto/quiz-result.dto';
import { SubmitAnswerDto } from './dto/submit-answer.dto';
import { Answer } from './entities/answer.entity';
import { QuizAttempt } from './entities/quiz-attempt.entity';
import { AttemptStatus } from './enums/attempt-status.enum';
import { QuizAttemptSummaryView } from './views/quiz-attempt-summary.view';

const UNIQUE_VIOLATION = '23505';

@Injectable()
export class QuizAttemptsService {
  constructor(
    @InjectRepository(QuizAttempt)
    private readonly attempts: Repository<QuizAttempt>,
    @InjectRepository(Answer)
    private readonly answers: Repository<Answer>,
    @InjectRepository(QuizAttemptSummaryView)
    private readonly summaries: Repository<QuizAttemptSummaryView>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly quizzesService: QuizzesService,
    private readonly questionsService: QuestionsService,
  ) {}

  async startQuiz(userId: string, quizId: string): Promise<{ attemptId: string; message: string }> {
    const quiz = await this.quizzesService.findById(quizId);
    if (!quiz.isActive) {
      throw new BadRequestException('This quiz is not active');
    }
    const totalQuestions = await this.questionsService.countByQuizId(quizId);
    if (totalQuestions === 0) {
      throw new BadRequestException('This quiz has no questions');
    }

    await this.expireOverdue({ userId, quizId });

    const previous = await this.attempts.find({ where: { userId, quizId } });
    if (previous.some((attempt) => attempt.status === AttemptStatus.IN_PROGRESS)) {
      throw new BadRequestException('You already have an in-progress attempt for this quiz');
    }
    if (!hasAttemptsLeft(previous.length, quiz.maxAttempts)) {
      throw new BadRequestException(
        `Maximum of ${quiz.maxAttempts} attempts reached for this quiz`,
      );
    }

    try {
      // Concurrent requests can all pass the checks above. The unique indexes on
      // quiz_attempts let exactly one of these inserts through.
      const attempt = await this.attempts.save(
        this.attempts.create({
          userId,
          quizId,
          attemptNumber: previous.length + 1,
          totalQuestions,
          status: AttemptStatus.IN_PROGRESS,
          startedAt: new Date(),
        }),
      );
      return { attemptId: attempt.id, message: 'Quiz attempt started successfully' };
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('An attempt for this quiz was just started');
      }
      throw error;
    }
  }

  async submitAnswer(
    userId: string,
    attemptId: string,
    { questionId, selectedOptionIndex }: SubmitAnswerDto,
  ): Promise<{ message: string }> {
    const expired = await this.dataSource.transaction(async (manager) => {
      const attempt = await this.lockOpenAttempt(manager, userId, attemptId);
      if (await this.expireIfOverdue(manager, attempt)) {
        return true;
      }

      const question = await this.questionsService.findById(questionId);
      if (question.quizId !== attempt.quizId) {
        throw new BadRequestException('Question does not belong to this quiz');
      }
      if (selectedOptionIndex >= question.options.length) {
        throw new BadRequestException('Selected option index is out of bounds');
      }

      // An answer can be changed until the attempt is submitted.
      await manager.getRepository(Answer).upsert(
        {
          attemptId,
          questionId,
          selectedOptionIndex,
          isCorrect: selectedOptionIndex === question.correctOptionIndex,
          answeredAt: new Date(),
        },
        ['attemptId', 'questionId'],
      );
      return false;
    });

    // Thrown after the transaction so that closing the attempt stays committed.
    if (expired) {
      throw new BadRequestException('Time limit exceeded. The attempt has been closed.');
    }
    return { message: 'Answer submitted successfully' };
  }

  async submitQuiz(userId: string, attemptId: string): Promise<QuizResultDto> {
    await this.dataSource.transaction(async (manager) => {
      const attempt = await this.lockOpenAttempt(manager, userId, attemptId);
      if (!(await this.expireIfOverdue(manager, attempt))) {
        await this.grade(manager, attempt, AttemptStatus.COMPLETED, new Date());
      }
    });
    return this.getResult(userId, attemptId);
  }

  async getResult(userId: string, attemptId: string): Promise<QuizResultDto> {
    let attempt = await this.findOwned(userId, attemptId);
    if (attempt.status === AttemptStatus.IN_PROGRESS) {
      await this.expireOverdue({ id: attemptId });
      attempt = await this.findOwned(userId, attemptId);
    }
    return this.toResult(attempt);
  }

  async getHistory(userId: string, quizId?: string): Promise<AttemptHistoryDto[]> {
    const where = { userId, ...(quizId && { quizId }) };
    await this.expireOverdue(where);
    // The view is refreshed on read, which keeps every write path free of it.
    await this.dataSource.query('REFRESH MATERIALIZED VIEW CONCURRENTLY quiz_attempt_summary');

    const rows = await this.summaries.find({ where, order: { startedAt: 'DESC' } });
    return rows.map((row) => ({
      attemptId: row.attemptId,
      quizId: row.quizId,
      quizTitle: row.quizTitle,
      attemptNumber: row.attemptNumber,
      score: Number(row.score ?? 0),
      totalQuestions: Number(row.totalQuestions),
      status: row.status,
      startedAt: row.startedAt,
      completedAt: row.completedAt,
    }));
  }

  private async findOwned(userId: string, attemptId: string): Promise<QuizAttempt> {
    const attempt = await this.attempts.findOne({
      where: { id: attemptId },
      relations: { quiz: true },
    });
    return assertOwned(attempt, userId);
  }

  /** Row lock: answering, submitting and expiring the same attempt run one at a time. */
  private async lockOpenAttempt(
    manager: EntityManager,
    userId: string,
    attemptId: string,
  ): Promise<QuizAttempt> {
    const attempt = assertOwned(
      await manager.getRepository(QuizAttempt).findOne({
        where: { id: attemptId },
        lock: { mode: 'pessimistic_write' },
      }),
      userId,
    );
    if (attempt.status !== AttemptStatus.IN_PROGRESS) {
      throw new BadRequestException('Quiz attempt is not in progress');
    }
    return attempt;
  }

  /** There is no scheduler: overdue attempts are closed the next time they are touched. */
  private async expireOverdue(where: FindOptionsWhere<QuizAttempt>): Promise<void> {
    const open = await this.attempts.find({
      where: { ...where, status: AttemptStatus.IN_PROGRESS },
      relations: { quiz: true },
    });

    for (const { id, startedAt, quiz } of open) {
      if (!isOverdue(startedAt, quiz.timeLimit)) {
        continue;
      }
      await this.dataSource.transaction(async (manager) => {
        const locked = await manager
          .getRepository(QuizAttempt)
          .findOne({ where: { id }, lock: { mode: 'pessimistic_write' } });
        if (locked?.status === AttemptStatus.IN_PROGRESS) {
          await this.expireIfOverdue(manager, locked);
        }
      });
    }
  }

  private async expireIfOverdue(manager: EntityManager, attempt: QuizAttempt): Promise<boolean> {
    const { timeLimit } = await this.quizzesService.findById(attempt.quizId);
    const deadline = deadlineOf(attempt.startedAt, timeLimit);
    if (!deadline || !isOverdue(attempt.startedAt, timeLimit)) {
      return false;
    }
    await this.grade(manager, attempt, AttemptStatus.EXPIRED, deadline);
    return true;
  }

  /** Late answers are never stored, so every stored answer counts. */
  private async grade(
    manager: EntityManager,
    attempt: QuizAttempt,
    status: AttemptStatus,
    completedAt: Date,
  ): Promise<void> {
    const correct = await manager
      .getRepository(Answer)
      .countBy({ attemptId: attempt.id, isCorrect: true });
    const total = await this.questionsService.countByQuizId(attempt.quizId);

    await manager.getRepository(QuizAttempt).update(attempt.id, {
      status,
      completedAt,
      score: scoreOf(correct, total),
    });
  }

  private async toResult(attempt: QuizAttempt): Promise<QuizResultDto> {
    const answers = await this.answers.find({
      where: { attemptId: attempt.id },
      relations: { question: true },
      order: { question: { order: 'ASC' } },
    });
    // Answers can still be changed while the attempt is open, so nothing about
    // their correctness may leave the server until it is closed.
    const closed = attempt.status !== AttemptStatus.IN_PROGRESS;

    return {
      attemptId: attempt.id,
      quizId: attempt.quizId,
      quizTitle: attempt.quiz.title,
      attemptNumber: attempt.attemptNumber,
      score: Number(attempt.score ?? 0),
      totalQuestions: await this.questionsService.countByQuizId(attempt.quizId),
      status: attempt.status,
      startedAt: attempt.startedAt,
      completedAt: attempt.completedAt,
      answers: answers.map((answer) => ({
        questionId: answer.questionId,
        questionText: answer.question.questionText,
        questionTextRu: answer.question.questionTextRu,
        selectedOptionIndex: answer.selectedOptionIndex,
        ...(closed && {
          correctOptionIndex: answer.question.correctOptionIndex,
          isCorrect: answer.isCorrect,
        }),
      })),
    };
  }
}

function assertOwned(attempt: QuizAttempt | null, userId: string): QuizAttempt {
  if (!attempt) {
    throw new NotFoundException('Quiz attempt not found');
  }
  if (attempt.userId !== userId) {
    throw new ForbiddenException('You do not have access to this quiz attempt');
  }
  return attempt;
}

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string }).code === UNIQUE_VIOLATION
  );
}
