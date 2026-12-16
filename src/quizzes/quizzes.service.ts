import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Quiz } from './entities/quiz.entity';
import { CreateQuizDto } from './dto/create-quiz.dto';
import { UpdateQuizDto } from './dto/update-quiz.dto';
import { QuizResponseDto } from './dto/quiz-response.dto';
import { UserRole } from '../common/enums/user-role.enum';
import { UserContextService } from '../common/context/user-context.service';

@Injectable()
export class QuizzesService {
  constructor(
    @InjectRepository(Quiz)
    private readonly quizRepository: Repository<Quiz>,
    private readonly userContextService: UserContextService,
  ) {}

  async create(createQuizDto: CreateQuizDto): Promise<QuizResponseDto> {
    const userId = this.userContextService.getUserId();

    const quiz = this.quizRepository.create({
      ...createQuizDto,
      createdBy: userId,
    });

    const savedQuiz = await this.quizRepository.save(quiz);
    return this.toResponseDto(savedQuiz);
  }

  async findAll(): Promise<QuizResponseDto[]> {
    const userRole = this.userContextService.getUserRole();
    let quizzes: Quiz[];

    // SUPER_ADMIN and ADMIN can see all quizzes (active and inactive)
    if (userRole === UserRole.SUPER_ADMIN || userRole === UserRole.ADMIN) {
      quizzes = await this.quizRepository.find();
    } else {
      quizzes = await this.quizRepository.find({
        where: { isActive: true },
      });
    }

    return quizzes.map(quiz => this.toResponseDto(quiz));
  }

  async findOne(id: string, skipRoleCheck: boolean = false): Promise<Quiz> {
    const quiz = await this.quizRepository.findOne({ where: { id } });

    if (!quiz) {
      throw new NotFoundException('Quiz not found');
    }

    if (!skipRoleCheck) {
      const userRole = this.userContextService.getUserRole();
      if (
        userRole !== UserRole.SUPER_ADMIN &&
        userRole !== UserRole.ADMIN &&
        !quiz.isActive
      ) {
        throw new NotFoundException('Quiz not found');
      }
    }

    return quiz;
  }

  async update(
    id: string,
    updateQuizDto: UpdateQuizDto,
  ): Promise<QuizResponseDto> {
    const userId = this.userContextService.getUserId();
    const userRole = this.userContextService.getUserRole();
    const quiz = await this.findOne(id, true); // Skip role check for internal use

    // Allow SUPER_ADMIN and ADMIN, or the quiz creator
    if (
      userRole !== UserRole.SUPER_ADMIN &&
      userRole !== UserRole.ADMIN &&
      quiz.createdBy !== userId
    ) {
      throw new ForbiddenException('You do not have permission to update this quiz');
    }

    Object.assign(quiz, updateQuizDto);
    const updatedQuiz = await this.quizRepository.save(quiz);

    return this.toResponseDto(updatedQuiz);
  }

  async remove(id: string): Promise<void> {
    const userId = this.userContextService.getUserId();
    const userRole = this.userContextService.getUserRole();
    const quiz = await this.findOne(id, true); // Skip role check for internal use

    // Allow SUPER_ADMIN and ADMIN, or the quiz creator
    if (
      userRole !== UserRole.SUPER_ADMIN &&
      userRole !== UserRole.ADMIN &&
      quiz.createdBy !== userId
    ) {
      throw new ForbiddenException('You do not have permission to delete this quiz');
    }

    await this.quizRepository.remove(quiz);
  }

  toResponseDto(quiz: Quiz): QuizResponseDto {
    return {
      id: quiz.id,
      title: quiz.title,
      titleRu: quiz.titleRu ?? null,
      description: quiz.description,
      descriptionRu: quiz.descriptionRu ?? null,
      timeLimit: quiz.timeLimit,
      isActive: quiz.isActive,
      maxRetakes: quiz.maxRetakes,
      createdBy: quiz.createdBy,
      createdAt: quiz.createdAt,
      updatedAt: quiz.updatedAt,
    };
  }
}
