import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { QuizzesService } from '../quizzes/quizzes.service';
import { Question } from './entities/question.entity';
import { QuestionsService } from './questions.service';

const as = (role: UserRole): AuthUser => ({ userId: 'u1', email: 'u1@example.com', role });
const stored = { id: 'qn1', quizId: 'q1', options: ['a', 'b', 'c'], correctOptionIndex: 2 };

describe('QuestionsService', () => {
  const repository = { find: jest.fn(), findOne: jest.fn(), save: jest.fn() };
  const quizzes = { findVisible: jest.fn() };
  const service = new QuestionsService(
    repository as unknown as Repository<Question>,
    quizzes as unknown as QuizzesService,
  );

  beforeEach(() => jest.resetAllMocks());

  it('keeps correct answers away from players', async () => {
    repository.find.mockResolvedValue([stored]);

    const [forPlayer] = await service.findForUser('q1', as(UserRole.USER));
    const [forAdmin] = await service.findForUser('q1', as(UserRole.ADMIN));

    expect(forPlayer).not.toHaveProperty('correctOptionIndex');
    expect(forAdmin.correctOptionIndex).toBe(2);
  });

  it('rejects options that no longer contain the correct index', async () => {
    repository.findOne.mockResolvedValue({ ...stored });

    await expect(service.update('q1', 'qn1', { options: ['a', 'b'] })).rejects.toThrow(
      BadRequestException,
    );
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('does not find a question under a different quiz', async () => {
    repository.findOne.mockResolvedValue(null);

    await expect(service.update('other', 'qn1', {})).rejects.toThrow(NotFoundException);
    expect(repository.findOne).toHaveBeenCalledWith({ where: { id: 'qn1', quizId: 'other' } });
  });
});
