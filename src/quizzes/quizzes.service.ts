import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthUser, isStaff } from '../common/decorators/current-user.decorator';
import { CreateQuizDto } from './dto/create-quiz.dto';
import { QuizResponseDto } from './dto/quiz-response.dto';
import { UpdateQuizDto } from './dto/update-quiz.dto';
import { Quiz } from './entities/quiz.entity';

@Injectable()
export class QuizzesService {
  constructor(
    @InjectRepository(Quiz)
    private readonly quizzes: Repository<Quiz>,
  ) {}

  async create(userId: string, dto: CreateQuizDto): Promise<QuizResponseDto> {
    const quiz = await this.quizzes.save(this.quizzes.create({ ...dto, createdBy: userId }));
    return toQuizResponse(quiz);
  }

  /** Players only see active quizzes. */
  async findAll(user: AuthUser): Promise<QuizResponseDto[]> {
    const quizzes = await this.quizzes.find(isStaff(user) ? {} : { where: { isActive: true } });
    return quizzes.map(toQuizResponse);
  }

  /** An inactive quiz does not exist as far as a player can tell. */
  async findVisible(id: string, user: AuthUser): Promise<QuizResponseDto> {
    const quiz = await this.findById(id);
    if (!quiz.isActive && !isStaff(user)) {
      throw new NotFoundException('Quiz not found');
    }
    return toQuizResponse(quiz);
  }

  async findById(id: string): Promise<Quiz> {
    const quiz = await this.quizzes.findOne({ where: { id } });
    if (!quiz) {
      throw new NotFoundException('Quiz not found');
    }
    return quiz;
  }

  async update(id: string, dto: UpdateQuizDto): Promise<QuizResponseDto> {
    const quiz = Object.assign(await this.findById(id), dto);
    return toQuizResponse(await this.quizzes.save(quiz));
  }

  async remove(id: string): Promise<void> {
    await this.quizzes.remove(await this.findById(id));
  }
}

function toQuizResponse(quiz: Quiz): QuizResponseDto {
  return {
    id: quiz.id,
    title: quiz.title,
    titleRu: quiz.titleRu,
    description: quiz.description,
    descriptionRu: quiz.descriptionRu,
    timeLimit: quiz.timeLimit,
    isActive: quiz.isActive,
    maxAttempts: quiz.maxAttempts,
    createdBy: quiz.createdBy,
    createdAt: quiz.createdAt,
    updatedAt: quiz.updatedAt,
  };
}
