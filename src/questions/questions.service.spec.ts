import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { QuestionsService } from './questions.service';
import { Question } from './entities/question.entity';
import { QuizzesService } from '../quizzes/quizzes.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { mockUserContext, clearUserContextMocks } from '../common/test-helpers/user-context.mock';
import { UserContextService } from '../common/context/user-context.service';

describe('QuestionsService', () => {
  let service: QuestionsService;
  let repository: jest.Mocked<Repository<Question>>;
  let quizzesService: any;

  const mockQuestion: Question = {
    id: 'question-123',
    quizId: 'quiz-123',
    questionText: 'What is 2+2?',
    questionTextRu: null,
    options: ['3', '4', '5', '6'],
    optionsRu: null,
    correctOptionIndex: 1,
    order: 1,
    version: 1,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    quiz: null,
  };

  const mockQuiz = {
    id: 'quiz-123',
    title: 'Test Quiz',
    description: 'Test',
    isActive: true,
    createdBy: 'admin-123',
  };

  beforeEach(async () => {
    const mockRepository = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
      remove: jest.fn(),
    };

    const mockQuizzesService = {
      findOne: jest.fn(),
    };

    const mockUserContextService = {
      getUserId: jest.fn().mockReturnValue('admin-123'),
      getUserRole: jest.fn().mockReturnValue('admin'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuestionsService,
        {
          provide: getRepositoryToken(Question),
          useValue: mockRepository,
        },
        {
          provide: QuizzesService,
          useValue: mockQuizzesService,
        },
        {
          provide: UserContextService,
          useValue: mockUserContextService,
        },
      ],
    }).compile();

    service = module.get<QuestionsService>(QuestionsService);
    repository = module.get(getRepositoryToken(Question));
    quizzesService = module.get(QuizzesService);
  });

  afterEach(() => {
    clearUserContextMocks();
    jest.clearAllMocks();
  });

  describe('create', () => {
    const createQuestionDto: CreateQuestionDto = {
      questionText: 'What is 2+2?',
      options: ['3', '4', '5', '6'],
      correctOptionIndex: 1,
      order: 1,
    };

    beforeEach(() => {
      mockUserContext({ userId: 'admin-123', role: 'admin' });
    });

    it('should create a question successfully', async () => {
      quizzesService.findOne.mockResolvedValue(mockQuiz as any);
      repository.create.mockReturnValue(mockQuestion);
      repository.save.mockResolvedValue(mockQuestion);

      const result = await service.create('quiz-123', createQuestionDto);

      expect(quizzesService.findOne).toHaveBeenCalledWith('quiz-123', true);
      expect(repository.create).toHaveBeenCalledWith({
        ...createQuestionDto,
        quizId: 'quiz-123',
      });
      expect(repository.save).toHaveBeenCalledWith(mockQuestion);
      expect(result).toMatchObject({
        id: mockQuestion.id,
        questionText: mockQuestion.questionText,
        correctOptionIndex: mockQuestion.correctOptionIndex,
      });
    });

    it('should throw BadRequestException if correctOptionIndex is out of bounds', async () => {
      const invalidDto: CreateQuestionDto = {
        ...createQuestionDto,
        correctOptionIndex: 10,
      };

      quizzesService.findOne.mockResolvedValue(mockQuiz as any);

      await expect(service.create('quiz-123', invalidDto)).rejects.toThrow(BadRequestException);
      await expect(service.create('quiz-123', invalidDto)).rejects.toThrow('correctOptionIndex is out of bounds');
    });
  });

  describe('findByQuizId', () => {
    const questions = [mockQuestion, { ...mockQuestion, id: 'question-456' }];

    it('should return questions without correct answers', async () => {
      repository.find.mockResolvedValue(questions);

      const result = await service.findByQuizId('quiz-123', false);

      expect(repository.find).toHaveBeenCalledWith({
        where: { quizId: 'quiz-123' },
        order: { order: 'ASC' },
      });
      expect(result).toHaveLength(2);
      expect(result[0].correctOptionIndex).toBeUndefined();
    });

    it('should return questions with correct answers when includeCorrectAnswer is true', async () => {
      repository.find.mockResolvedValue(questions);

      const result = await service.findByQuizId('quiz-123', true);

      expect(result).toHaveLength(2);
      expect(result[0].correctOptionIndex).toBe(mockQuestion.correctOptionIndex);
    });

    it('should return empty array when no questions exist', async () => {
      repository.find.mockResolvedValue([]);

      const result = await service.findByQuizId('quiz-123', false);

      expect(result).toEqual([]);
    });
  });

  describe('findOne', () => {
    it('should return a question by id', async () => {
      repository.findOne.mockResolvedValue(mockQuestion);

      const result = await service.findOne('question-123');

      expect(repository.findOne).toHaveBeenCalledWith({ where: { id: 'question-123' } });
      expect(result).toEqual(mockQuestion);
    });

    it('should throw NotFoundException when question does not exist', async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(service.findOne('non-existent')).rejects.toThrow(NotFoundException);
      await expect(service.findOne('non-existent')).rejects.toThrow('Question not found');
    });
  });

  describe('update', () => {
    const updateQuestionDto: UpdateQuestionDto = {
      questionText: 'Updated question?',
      options: ['A', 'B', 'C', 'D'],
      correctOptionIndex: 2,
    };

    beforeEach(() => {
      mockUserContext({ userId: 'admin-123', role: 'admin' });
    });

    it('should update question successfully', async () => {
      const updatedQuestion = { ...mockQuestion, ...updateQuestionDto };
      repository.findOne.mockResolvedValue(mockQuestion);
      quizzesService.findOne.mockResolvedValue(mockQuiz as any);
      repository.save.mockResolvedValue(updatedQuestion);

      const result = await service.update('question-123', updateQuestionDto);

      expect(repository.findOne).toHaveBeenCalledWith({ where: { id: 'question-123' } });
      expect(quizzesService.findOne).toHaveBeenCalledWith('quiz-123', true);
      expect(repository.save).toHaveBeenCalled();
      expect(result.questionText).toBe('Updated question?');
    });

    it('should throw NotFoundException when question does not exist', async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(service.update('non-existent', updateQuestionDto)).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when correctOptionIndex is out of bounds', async () => {
      const invalidUpdate: UpdateQuestionDto = {
        options: ['A', 'B'],
        correctOptionIndex: 5,
      };

      repository.findOne.mockResolvedValue(mockQuestion);
      quizzesService.findOne.mockResolvedValue(mockQuiz as any);

      await expect(service.update('question-123', invalidUpdate)).rejects.toThrow(BadRequestException);
    });
  });

  describe('remove', () => {
    beforeEach(() => {
      mockUserContext({ userId: 'admin-123', role: 'admin' });
    });

    it('should remove question successfully', async () => {
      repository.findOne.mockResolvedValue(mockQuestion);
      quizzesService.findOne.mockResolvedValue(mockQuiz as any);
      repository.remove.mockResolvedValue(mockQuestion);

      await service.remove('question-123');

      expect(repository.findOne).toHaveBeenCalledWith({ where: { id: 'question-123' } });
      expect(quizzesService.findOne).toHaveBeenCalledWith('quiz-123', true);
      expect(repository.remove).toHaveBeenCalledWith(mockQuestion);
    });

    it('should throw NotFoundException when question does not exist', async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(service.remove('non-existent')).rejects.toThrow(NotFoundException);
      expect(repository.remove).not.toHaveBeenCalled();
    });
  });
});