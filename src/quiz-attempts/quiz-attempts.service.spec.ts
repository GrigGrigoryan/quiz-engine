import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken, getDataSourceToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { QuizAttemptsService } from './quiz-attempts.service';
import { QuizAttempt } from './entities/quiz-attempt.entity';
import { Answer } from './entities/answer.entity';
import { QuizAttemptSummaryView } from './views/quiz-attempt-summary.view';
import { AnswerDetailView } from './views/answer-detail.view';
import { QuizzesService } from '../quizzes/quizzes.service';
import { QuestionsService } from '../questions/questions.service';
import { MaterializedViewRefreshService } from '../database/materialized-view-refresh.service';
import { AttemptStatus } from './enums/attempt-status.enum';
import { mockUserContext, clearUserContextMocks } from '../common/test-helpers/user-context.mock';
import { UserContextService } from '../common/context/user-context.service';

describe('QuizAttemptsService', () => {
  let service: QuizAttemptsService;
  let module: TestingModule;
  let attemptRepository: jest.Mocked<Repository<QuizAttempt>>;
  let answerRepository: jest.Mocked<Repository<Answer>>;
  let quizzesService: any;
  let questionsService: any;
  let dataSource: any;
  let mockQueryBuilder: any;

  const mockQuiz = {
    id: 'quiz-123',
    title: 'Test Quiz',
    description: 'Test',
    isActive: true,
    maxRetakes: 3,
    timeLimit: 30,
  };

  const mockQuestion = {
    id: 'question-123',
    quizId: 'quiz-123',
    questionText: 'What is 2+2?',
    options: ['3', '4', '5', '6'],
    correctOptionIndex: 1,
    order: 1,
  };

  const mockAttempt: any = {
    id: 'attempt-123',
    userId: 'user-123',
    quizId: 'quiz-123',
    attemptNumber: 1,
    status: AttemptStatus.IN_PROGRESS,
    startedAt: new Date(),
    completedAt: null,
    score: null,
    quiz: mockQuiz,
    user: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockAnswer = {
    id: 'answer-123',
    attemptId: 'attempt-123',
    questionId: 'question-123',
    selectedOptionIndex: 1,
    answeredAt: new Date(),
    question: mockQuestion as any,
  };

  beforeEach(async () => {
    mockQueryBuilder = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      setLock: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([]),
      getOne: jest.fn().mockResolvedValue({ ...mockAttempt, quiz: mockQuiz }),
      innerJoinAndSelect: jest.fn().mockReturnThis(),
    };

    const mockAttemptRepository = {
      create: jest.fn(),
      save: jest.fn(),
      findOne: jest.fn(),
      find: jest.fn(),
      createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
    };

    const mockAnswerRepository = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn().mockResolvedValue([]),
      findOne: jest.fn(),
    };

    const mockDataSource = {
      transaction: jest.fn((cb) => {
        const manager = {
          getRepository: jest.fn((entity) => {
            if (entity === QuizAttempt) return mockAttemptRepository;
            if (entity === Answer) return mockAnswerRepository;
            return null;
          }),
        };
        return cb(manager);
      }),
    };

    const mockQuizzesService = {
      findOne: jest.fn(),
    };

    const mockQuestionsService = {
      findByQuizId: jest.fn().mockResolvedValue([]),
      findOne: jest.fn(),
    };

    const mockViewRefreshService = {
      refreshQuizAttemptSummary: jest.fn().mockResolvedValue(undefined),
      refreshAnswerDetail: jest.fn().mockResolvedValue(undefined),
    };

    module = await Test.createTestingModule({
      providers: [
        QuizAttemptsService,
        {
          provide: getRepositoryToken(QuizAttempt),
          useValue: mockAttemptRepository,
        },
        {
          provide: getRepositoryToken(Answer),
          useValue: mockAnswerRepository,
        },
        {
          provide: getRepositoryToken(QuizAttemptSummaryView),
          useValue: { find: jest.fn(), findOne: jest.fn() },
        },
        {
          provide: getRepositoryToken(AnswerDetailView),
          useValue: { find: jest.fn() },
        },
        {
          provide: getDataSourceToken(),
          useValue: mockDataSource,
        },
        {
          provide: QuizzesService,
          useValue: mockQuizzesService,
        },
        {
          provide: QuestionsService,
          useValue: mockQuestionsService,
        },
        {
          provide: MaterializedViewRefreshService,
          useValue: mockViewRefreshService,
        },
        {
          provide: UserContextService,
          useValue: {
            getUserId: jest.fn().mockReturnValue('user-123'),
          },
        },
      ],
    }).compile();

    service = module.get<QuizAttemptsService>(QuizAttemptsService);
    attemptRepository = module.get(getRepositoryToken(QuizAttempt));
    answerRepository = module.get(getRepositoryToken(Answer));
    quizzesService = module.get(QuizzesService);
    questionsService = module.get(QuestionsService);
    dataSource = module.get(getDataSourceToken());
  });

  afterEach(() => {
    clearUserContextMocks();
    jest.clearAllMocks();
  });

  describe('startQuiz', () => {
    beforeEach(() => {
      mockUserContext({ userId: 'user-123', role: 'user' });
      questionsService.findByQuizId.mockResolvedValue([mockQuestion] as any);
    });

    it('should start a quiz attempt successfully', async () => {
      quizzesService.findOne.mockResolvedValue(mockQuiz as any);
      attemptRepository.findOne.mockResolvedValue(null); // No in-progress attempt
      const createQueryBuilder: any = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        setLock: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      };
      attemptRepository.createQueryBuilder.mockReturnValue(createQueryBuilder);
      attemptRepository.create.mockReturnValue(mockAttempt);
      attemptRepository.save.mockResolvedValue(mockAttempt);

      const result = await service.startQuiz('quiz-123');

      expect(quizzesService.findOne).toHaveBeenCalledWith('quiz-123', true);
      expect(result).toMatchObject({
        attemptId: 'attempt-123',
        message: 'Quiz attempt started successfully',
      });
    });

    it('should throw BadRequestException if quiz is not active', async () => {
      quizzesService.findOne.mockResolvedValue({ ...mockQuiz, isActive: false } as any);

      await expect(service.startQuiz('quiz-123')).rejects.toThrow(BadRequestException);
      await expect(service.startQuiz('quiz-123')).rejects.toThrow('This quiz is not active');
    });

    it('should throw BadRequestException if user already has in-progress attempt', async () => {
      quizzesService.findOne.mockResolvedValue(mockQuiz as any);
      attemptRepository.findOne.mockResolvedValue(mockAttempt);

      await expect(service.startQuiz('quiz-123')).rejects.toThrow(BadRequestException);
      await expect(service.startQuiz('quiz-123')).rejects.toThrow('You already have an in-progress attempt for this quiz');
    });

    it('should throw BadRequestException if quiz has no questions', async () => {
      quizzesService.findOne.mockResolvedValue(mockQuiz as any);
      attemptRepository.findOne.mockResolvedValue(null);
      questionsService.findByQuizId.mockResolvedValue([]);

      // Mock the createQueryBuilder for retake limit check (even though it won't be reached)
      const createQueryBuilder: any = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        setLock: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      };
      attemptRepository.createQueryBuilder.mockReturnValue(createQueryBuilder);

      await expect(service.startQuiz('quiz-123')).rejects.toThrow(BadRequestException);
      await expect(service.startQuiz('quiz-123')).rejects.toThrow('This quiz has no questions');
    });
  });

  describe('submitAnswer', () => {
    const submitAnswerDto = {
      questionId: 'question-123',
      selectedOptionIndex: 1,
    };

    beforeEach(() => {
      mockUserContext({ userId: 'user-123', role: 'user' });
      attemptRepository.findOne.mockResolvedValue(mockAttempt);
      questionsService.findOne.mockResolvedValue(mockQuestion as any);
      answerRepository.findOne.mockResolvedValue(null); // No existing answer
      answerRepository.create.mockReturnValue(mockAnswer as any);
      answerRepository.save.mockResolvedValue(mockAnswer as any);
    });

    it('should submit answer successfully', async () => {
      const result = await service.submitAnswer('attempt-123', submitAnswerDto);

      expect(attemptRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'attempt-123' },
        relations: ['quiz'],
      });
      expect(questionsService.findOne).toHaveBeenCalledWith('question-123');
      expect(result).toEqual({ message: 'Answer submitted successfully' });
    });

    it('should throw NotFoundException if attempt not found', async () => {
      attemptRepository.findOne.mockResolvedValue(null);

      await expect(service.submitAnswer('non-existent', submitAnswerDto)).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if answer already submitted', async () => {
      answerRepository.findOne.mockResolvedValue(mockAnswer as any);

      await expect(service.submitAnswer('attempt-123', submitAnswerDto)).rejects.toThrow(BadRequestException);
      await expect(service.submitAnswer('attempt-123', submitAnswerDto)).rejects.toThrow('Answer already submitted for this question');
    });
  });

  describe('submitQuiz', () => {
    beforeEach(() => {
      mockUserContext({ userId: 'user-123', role: 'user' });
      attemptRepository.findOne.mockResolvedValue(mockAttempt);
      questionsService.findByQuizId.mockResolvedValue([mockQuestion] as any);
      answerRepository.find.mockResolvedValue([mockAnswer] as any);
      attemptRepository.save.mockResolvedValue({
        ...mockAttempt,
        status: AttemptStatus.COMPLETED,
        score: 100,
        completedAt: new Date(),
      });
    });

    it('should submit quiz and calculate score', async () => {
      const mockSummaryView = module.get(getRepositoryToken(QuizAttemptSummaryView));
      const mockDetailView = module.get(getRepositoryToken(AnswerDetailView));

      mockSummaryView.findOne.mockResolvedValue({
        attemptId: 'attempt-123',
        totalQuestions: 1,
        score: 100,
      } as any);
      mockDetailView.find.mockResolvedValue([
        {
          questionId: 'question-123',
          questionText: mockQuestion.questionText,
          selectedOptionIndex: 1,
          correctOptionIndex: 1,
          isCorrect: true,
        },
      ] as any);

      const result = await service.submitQuiz('attempt-123');

      expect(result).toMatchObject({
        attemptId: 'attempt-123',
        status: AttemptStatus.COMPLETED,
      });
    });

    it('should throw BadRequestException if quiz not in progress', async () => {
      attemptRepository.findOne.mockResolvedValue({
        ...mockAttempt,
        status: AttemptStatus.COMPLETED,
      });

      await expect(service.submitQuiz('attempt-123')).rejects.toThrow(BadRequestException);
      await expect(service.submitQuiz('attempt-123')).rejects.toThrow('Quiz attempt is not in progress');
    });
  });

  describe('getResult', () => {
    beforeEach(() => {
      mockUserContext({ userId: 'user-123', role: 'user' });
    });

    it('should return quiz result for completed attempt', async () => {
      const completedAttempt = {
        ...mockAttempt,
        status: AttemptStatus.COMPLETED,
        score: 100,
        completedAt: new Date(),
      };
      attemptRepository.findOne.mockResolvedValue(completedAttempt);

      const mockSummaryView = module.get(getRepositoryToken(QuizAttemptSummaryView));
      const mockDetailView = module.get(getRepositoryToken(AnswerDetailView));

      mockSummaryView.findOne.mockResolvedValue({
        attemptId: 'attempt-123',
        totalQuestions: 1,
      } as any);
      mockDetailView.find.mockResolvedValue([
        {
          questionId: 'question-123',
          questionText: mockQuestion.questionText,
          selectedOptionIndex: 1,
          correctOptionIndex: 1,
          isCorrect: true,
        },
      ] as any);

      const result = await service.getResult('attempt-123');

      expect(result).toMatchObject({
        attemptId: 'attempt-123',
        score: 100,
        status: AttemptStatus.COMPLETED,
      });
    });

    it('should throw NotFoundException if attempt not found', async () => {
      attemptRepository.findOne.mockResolvedValue(null);

      await expect(service.getResult('non-existent')).rejects.toThrow(NotFoundException);
    });

    it('should return partial results if quiz still in progress', async () => {
      // Create attempt with no time limit to avoid auto-submission
      const inProgressAttempt = {
        ...mockAttempt,
        status: AttemptStatus.IN_PROGRESS,
        quiz: { ...mockQuiz, timeLimit: null },
      };

      // Mock all findOne calls (test calls getResult twice, each call uses findOne twice)
      attemptRepository.findOne
        .mockResolvedValueOnce(inProgressAttempt)
        .mockResolvedValueOnce(inProgressAttempt)
        .mockResolvedValueOnce(inProgressAttempt)
        .mockResolvedValueOnce(inProgressAttempt);

      // Now getResult returns partial results for in-progress quizzes instead of throwing
      const result = await service.getResult('attempt-123');

      expect(result).toBeDefined();
      expect(result.status).toBe(AttemptStatus.IN_PROGRESS);
      expect(result.attemptId).toBe('attempt-123');
    });
  });

  describe('getHistory', () => {
    beforeEach(() => {
      mockUserContext({ userId: 'user-123', role: 'user' });
    });

    it('should return user quiz history', async () => {
      const mockSummaryView = module.get(getRepositoryToken(QuizAttemptSummaryView));

      mockSummaryView.find.mockResolvedValue([
        {
          attemptId: 'attempt-123',
          quizId: 'quiz-123',
          quizTitle: 'Test Quiz',
          attemptNumber: 1,
          score: 100,
          totalQuestions: 1,
          status: AttemptStatus.COMPLETED,
          startedAt: new Date(),
          completedAt: new Date(),
        },
      ] as any);

      const result = await service.getHistory();

      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        attemptId: 'attempt-123',
        quizTitle: 'Test Quiz',
        score: 100,
      });
    });

    it('should filter history by quizId when provided', async () => {
      const mockSummaryView = module.get(getRepositoryToken(QuizAttemptSummaryView));
      mockSummaryView.find.mockResolvedValue([]);

      await service.getHistory('quiz-123');

      expect(mockSummaryView.find).toHaveBeenCalledWith({
        where: { userId: 'user-123', quizId: 'quiz-123' },
        order: { startedAt: 'DESC' },
      });
    });
  });
});