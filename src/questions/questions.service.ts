import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Question } from './entities/question.entity';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { QuestionResponseDto } from './dto/question-response.dto';
import { QuizzesService } from '../quizzes/quizzes.service';
import { UserRole } from '../common/enums/user-role.enum';
import { UserContextService } from '../common/context/user-context.service';

@Injectable()
export class QuestionsService {
  constructor(
    @InjectRepository(Question)
    private readonly questionRepository: Repository<Question>,
    private readonly quizzesService: QuizzesService,
    private readonly userContextService: UserContextService,
  ) {}

  async create(
    quizId: string,
    createQuestionDto: CreateQuestionDto,
  ): Promise<QuestionResponseDto> {
    const userId = this.userContextService.getUserId();
    const userRole = this.userContextService.getUserRole();
    const quiz = await this.quizzesService.findOne(quizId, true); // Skip role check for internal use

    // Allow SUPER_ADMIN and ADMIN, or the quiz creator
    if (
      userRole !== UserRole.SUPER_ADMIN &&
      userRole !== UserRole.ADMIN &&
      quiz.createdBy !== userId
    ) {
      throw new ForbiddenException('You do not have permission to add questions to this quiz');
    }

    if (createQuestionDto.correctOptionIndex >= createQuestionDto.options.length) {
      throw new BadRequestException('correctOptionIndex is out of bounds');
    }

    // Auto-assign order if not provided
    let order = createQuestionDto.order;
    if (!order) {
      const existingQuestions = await this.questionRepository.find({
        where: { quizId },
        order: { order: 'DESC' },
        take: 1,
      });
      order = existingQuestions.length > 0 ? existingQuestions[0].order + 1 : 1;
    }

    const question = this.questionRepository.create({
      ...createQuestionDto,
      quizId,
      order,
    });

    const savedQuestion = await this.questionRepository.save(question);
    return this.toResponseDto(savedQuestion, true);
  }

  async findByQuizId(quizId: string, includeCorrectAnswer: boolean = false): Promise<QuestionResponseDto[]> {
    const questions = await this.questionRepository.find({
      where: { quizId },
      order: { order: 'ASC' },
    });

    return questions.map(q => this.toResponseDto(q, includeCorrectAnswer));
  }

  async findOne(id: string): Promise<Question> {
    const question = await this.questionRepository.findOne({ where: { id } });
    if (!question) {
      throw new NotFoundException('Question not found');
    }
    return question;
  }

  async update(
    id: string,
    updateQuestionDto: UpdateQuestionDto,
  ): Promise<QuestionResponseDto> {
    const userId = this.userContextService.getUserId();
    const userRole = this.userContextService.getUserRole();
    const question = await this.findOne(id);
    const quiz = await this.quizzesService.findOne(question.quizId, true); // Skip role check for internal use

    // Allow SUPER_ADMIN and ADMIN, or the quiz creator
    if (
      userRole !== UserRole.SUPER_ADMIN &&
      userRole !== UserRole.ADMIN &&
      quiz.createdBy !== userId
    ) {
      throw new ForbiddenException('You do not have permission to update this question');
    }

    if (
      updateQuestionDto.correctOptionIndex !== undefined &&
      updateQuestionDto.options &&
      updateQuestionDto.correctOptionIndex >= updateQuestionDto.options.length
    ) {
      throw new BadRequestException('correctOptionIndex is out of bounds');
    }

    Object.assign(question, updateQuestionDto);
    const updatedQuestion = await this.questionRepository.save(question);

    return this.toResponseDto(updatedQuestion, true);
  }

  async remove(id: string): Promise<void> {
    const userId = this.userContextService.getUserId();
    const userRole = this.userContextService.getUserRole();
    const question = await this.findOne(id);
    const quiz = await this.quizzesService.findOne(question.quizId, true); // Skip role check for internal use

    // Allow SUPER_ADMIN and ADMIN, or the quiz creator
    if (
      userRole !== UserRole.SUPER_ADMIN &&
      userRole !== UserRole.ADMIN &&
      quiz.createdBy !== userId
    ) {
      throw new ForbiddenException('You do not have permission to delete this question');
    }

    await this.questionRepository.remove(question);
  }

  private toResponseDto(question: Question, includeCorrectAnswer: boolean): QuestionResponseDto {
    const dto: QuestionResponseDto = {
      id: question.id,
      quizId: question.quizId,
      questionText: question.questionText,
      questionTextRu: question.questionTextRu ?? null,
      options: question.options,
      optionsRu: question.optionsRu ?? null,
      order: question.order,
      createdAt: question.createdAt,
      updatedAt: question.updatedAt,
    };

    if (includeCorrectAnswer) {
      dto.correctOptionIndex = question.correctOptionIndex;
    }

    return dto;
  }
}
