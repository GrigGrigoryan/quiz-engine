import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthUser, isStaff } from '../common/decorators/current-user.decorator';
import { QuizzesService } from '../quizzes/quizzes.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { QuestionResponseDto } from './dto/question-response.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { Question } from './entities/question.entity';

@Injectable()
export class QuestionsService {
  constructor(
    @InjectRepository(Question)
    private readonly questions: Repository<Question>,
    private readonly quizzesService: QuizzesService,
  ) {}

  async create(quizId: string, dto: CreateQuestionDto): Promise<QuestionResponseDto> {
    await this.quizzesService.findById(quizId);
    assertIndexInRange(dto.correctOptionIndex, dto.options);

    let { order } = dto;
    if (!order) {
      const last = await this.questions.findOne({ where: { quizId }, order: { order: 'DESC' } });
      order = (last?.order ?? 0) + 1;
    }

    const question = await this.questions.save(this.questions.create({ ...dto, quizId, order }));
    return toQuestionResponse(question, true);
  }

  /** Only staff get the correct answers. */
  async findForUser(quizId: string, user: AuthUser): Promise<QuestionResponseDto[]> {
    await this.quizzesService.findVisible(quizId, user);
    const questions = await this.questions.find({ where: { quizId }, order: { order: 'ASC' } });
    return questions.map((question) => toQuestionResponse(question, isStaff(user)));
  }

  countByQuizId(quizId: string): Promise<number> {
    return this.questions.countBy({ quizId });
  }

  async findById(id: string): Promise<Question> {
    const question = await this.questions.findOne({ where: { id } });
    if (!question) {
      throw new NotFoundException('Question not found');
    }
    return question;
  }

  async update(quizId: string, id: string, dto: UpdateQuestionDto): Promise<QuestionResponseDto> {
    const question = Object.assign(await this.findInQuiz(quizId, id), dto);
    // Checked after merging: either field alone can make the pair invalid.
    assertIndexInRange(question.correctOptionIndex, question.options);
    return toQuestionResponse(await this.questions.save(question), true);
  }

  async remove(quizId: string, id: string): Promise<void> {
    await this.questions.remove(await this.findInQuiz(quizId, id));
  }

  private async findInQuiz(quizId: string, id: string): Promise<Question> {
    const question = await this.questions.findOne({ where: { id, quizId } });
    if (!question) {
      throw new NotFoundException('Question not found');
    }
    return question;
  }
}

function assertIndexInRange(index: number, options: string[]): void {
  if (index >= options.length) {
    throw new BadRequestException('correctOptionIndex is out of bounds');
  }
}

function toQuestionResponse(question: Question, includeAnswer: boolean): QuestionResponseDto {
  return {
    id: question.id,
    quizId: question.quizId,
    questionText: question.questionText,
    questionTextRu: question.questionTextRu,
    options: question.options,
    optionsRu: question.optionsRu,
    order: question.order,
    createdAt: question.createdAt,
    updatedAt: question.updatedAt,
    ...(includeAnswer && { correctOptionIndex: question.correctOptionIndex }),
  };
}
