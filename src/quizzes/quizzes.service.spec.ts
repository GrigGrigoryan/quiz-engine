import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { Quiz } from './entities/quiz.entity';
import { QuizzesService } from './quizzes.service';

const as = (role: UserRole): AuthUser => ({ userId: 'u1', email: 'u1@example.com', role });

describe('QuizzesService', () => {
  const repository = { find: jest.fn(), findOne: jest.fn() };
  const service = new QuizzesService(repository as unknown as Repository<Quiz>);

  beforeEach(() => jest.resetAllMocks());

  it('lists only active quizzes to players', async () => {
    repository.find.mockResolvedValue([]);

    await service.findAll(as(UserRole.USER));

    expect(repository.find).toHaveBeenCalledWith({ where: { isActive: true } });
  });

  it.each([UserRole.ADMIN, UserRole.SUPER_ADMIN])('lists every quiz to %s', async (role) => {
    repository.find.mockResolvedValue([]);

    await service.findAll(as(role));

    expect(repository.find).toHaveBeenCalledWith({});
  });

  it('hides an inactive quiz from players but not from admins', async () => {
    repository.findOne.mockResolvedValue({ id: 'q1', isActive: false });

    await expect(service.findVisible('q1', as(UserRole.USER))).rejects.toThrow(NotFoundException);
    await expect(service.findVisible('q1', as(UserRole.ADMIN))).resolves.toMatchObject({
      id: 'q1',
    });
  });
});
