import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotFoundException } from '@nestjs/common';
import { QuizzesService } from './quizzes.service';
import { Quiz } from './entities/quiz.entity';
import { CreateQuizDto } from './dto/create-quiz.dto';
import { UpdateQuizDto } from './dto/update-quiz.dto';
import { mockUserContext, clearUserContextMocks } from '../common/test-helpers/user-context.mock';
import { UserContextService } from '../common/context/user-context.service';

describe('QuizzesService', () => {
  let service: QuizzesService;
  let repository: jest.Mocked<Repository<Quiz>>;
  let mockUserContextService: any;

  const mockQuiz: Quiz = {
    id: 'quiz-123',
    title: 'Test Quiz',
    titleRu: null,
    description: 'Test Description',
    descriptionRu: null,
    timeLimit: 30,
    isActive: true,
    maxRetakes: 3,
    createdBy: 'admin-123',
    version: 1,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    creator: null,
  };

  beforeEach(async () => {
    const mockRepository = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
      remove: jest.fn(),
    };

    mockUserContextService = {
      getUserId: jest.fn().mockReturnValue('admin-123'),
      getUserRole: jest.fn().mockReturnValue('admin'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuizzesService,
        {
          provide: getRepositoryToken(Quiz),
          useValue: mockRepository,
        },
        {
          provide: UserContextService,
          useValue: mockUserContextService,
        },
      ],
    }).compile();

    service = module.get<QuizzesService>(QuizzesService);
    repository = module.get(getRepositoryToken(Quiz));
  });

  afterEach(() => {
    clearUserContextMocks();
    jest.clearAllMocks();
  });

  describe('create', () => {
    const createQuizDto: CreateQuizDto = {
      title: 'New Quiz',
      description: 'New Description',
      timeLimit: 60,
      isActive: true,
      maxRetakes: 5,
    };

    beforeEach(() => {
      mockUserContext({ userId: 'admin-123', role: 'admin' });
    });

    it('should create a quiz with the current user as creator', async () => {
      repository.create.mockReturnValue(mockQuiz);
      repository.save.mockResolvedValue(mockQuiz);

      const result = await service.create(createQuizDto);

      expect(repository.create).toHaveBeenCalledWith({
        ...createQuizDto,
        createdBy: 'admin-123',
      });
      expect(repository.save).toHaveBeenCalledWith(mockQuiz);
      expect(result).toMatchObject({
        id: mockQuiz.id,
        title: mockQuiz.title,
        maxRetakes: mockQuiz.maxRetakes,
      });
    });

    it('should handle null timeLimit', async () => {
      const untimedQuiz = { ...mockQuiz, timeLimit: null };
      repository.create.mockReturnValue(untimedQuiz);
      repository.save.mockResolvedValue(untimedQuiz);

      const result = await service.create({ ...createQuizDto, timeLimit: null });

      expect(result.timeLimit).toBeNull();
    });

    it('should handle unlimited retakes (-1)', async () => {
      const unlimitedQuiz = { ...mockQuiz, maxRetakes: -1 };
      repository.create.mockReturnValue(unlimitedQuiz);
      repository.save.mockResolvedValue(unlimitedQuiz);

      const result = await service.create({ ...createQuizDto, maxRetakes: -1 });

      expect(result.maxRetakes).toBe(-1);
    });
  });

  describe('findAll', () => {
    it('should return all quizzes for admin', async () => {
      mockUserContext({ userId: 'admin-123', role: 'admin' });
      const quizzes = [mockQuiz, { ...mockQuiz, id: 'quiz-456' }];
      repository.find.mockResolvedValue(quizzes);

      const result = await service.findAll();

      expect(repository.find).toHaveBeenCalledWith();
      expect(result).toHaveLength(2);
    });

    it('should return only active quizzes for regular users', async () => {
      mockUserContext({ userId: 'user-123', role: 'user' });
      mockUserContextService.getUserId.mockReturnValue('user-123');
      mockUserContextService.getUserRole.mockReturnValue('user');
      const activeQuizzes = [mockQuiz];
      repository.find.mockResolvedValue(activeQuizzes);

      const result = await service.findAll();

      expect(repository.find).toHaveBeenCalledWith({
        where: { isActive: true },
      });
      expect(result).toHaveLength(1);
    });

    it('should return empty array when no quizzes exist', async () => {
      mockUserContext({ userId: 'user-123', role: 'user' });
      repository.find.mockResolvedValue([]);

      const result = await service.findAll();

      expect(result).toEqual([]);
    });
  });

  describe('findOne', () => {
    beforeEach(() => {
      mockUserContext({ userId: 'admin-123', role: 'admin' });
    });

    it('should return a quiz by id', async () => {
      repository.findOne.mockResolvedValue(mockQuiz);

      const result = await service.findOne('quiz-123');

      expect(repository.findOne).toHaveBeenCalledWith({ where: { id: 'quiz-123' } });
      expect(result).toEqual(mockQuiz);
    });

    it('should throw NotFoundException when quiz does not exist', async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(service.findOne('non-existent')).rejects.toThrow(NotFoundException);
      await expect(service.findOne('non-existent')).rejects.toThrow('Quiz not found');
    });

    it('should hide inactive quizzes from regular users', async () => {
      mockUserContext({ userId: 'user-123', role: 'user' });
      mockUserContextService.getUserId.mockReturnValue('user-123');
      mockUserContextService.getUserRole.mockReturnValue('user');
      const inactiveQuiz = { ...mockQuiz, isActive: false };
      repository.findOne.mockResolvedValue(inactiveQuiz);

      await expect(service.findOne('quiz-123')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    const updateQuizDto: UpdateQuizDto = {
      title: 'Updated Quiz',
      description: 'Updated Description',
    };

    beforeEach(() => {
      mockUserContext({ userId: 'admin-123', role: 'admin' });
    });

    it('should update quiz successfully', async () => {
      const updatedQuiz = { ...mockQuiz, ...updateQuizDto, version: 2 };
      repository.findOne.mockResolvedValue(mockQuiz);
      repository.save.mockResolvedValue(updatedQuiz);

      const result = await service.update('quiz-123', updateQuizDto);

      expect(repository.findOne).toHaveBeenCalledWith({ where: { id: 'quiz-123' } });
      expect(repository.save).toHaveBeenCalled();
      expect(result.title).toBe('Updated Quiz');
      expect(result.description).toBe('Updated Description');
    });

    it('should throw NotFoundException when quiz does not exist', async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(service.update('non-existent', updateQuizDto)).rejects.toThrow(NotFoundException);
    });

    it('should update only provided fields', async () => {
      const partialUpdate: UpdateQuizDto = { isActive: false };
      const updatedQuiz = { ...mockQuiz, isActive: false };
      repository.findOne.mockResolvedValue(mockQuiz);
      repository.save.mockResolvedValue(updatedQuiz);

      const result = await service.update('quiz-123', partialUpdate);

      expect(result.isActive).toBe(false);
      expect(result.title).toBe(mockQuiz.title);
    });
  });

  describe('remove', () => {
    beforeEach(() => {
      mockUserContext({ userId: 'admin-123', role: 'admin' });
    });

    it('should remove quiz successfully', async () => {
      repository.findOne.mockResolvedValue(mockQuiz);
      repository.remove.mockResolvedValue(mockQuiz);

      await service.remove('quiz-123');

      expect(repository.findOne).toHaveBeenCalledWith({ where: { id: 'quiz-123' } });
      expect(repository.remove).toHaveBeenCalledWith(mockQuiz);
    });

    it('should throw NotFoundException when quiz does not exist', async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(service.remove('non-existent')).rejects.toThrow(NotFoundException);
      expect(repository.remove).not.toHaveBeenCalled();
    });
  });
});