import { ConflictException, ForbiddenException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { UserRole } from '../common/enums/user-role.enum';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';

describe('UsersService', () => {
  const repository = { findOne: jest.fn(), create: jest.fn(), save: jest.fn() };
  const service = new UsersService(repository as unknown as Repository<User>);

  beforeEach(() => {
    jest.resetAllMocks();
    repository.create.mockImplementation((user: object) => user);
    repository.save.mockImplementation((user: object) => Promise.resolve(user));
  });

  it('stores a hash and never returns the password', async () => {
    repository.findOne.mockResolvedValue(null);

    const result = await service.create({ email: 'a@example.com', password: 'secret123' });

    const [saved] = repository.save.mock.calls[0] as [User];
    expect(await bcrypt.compare('secret123', saved.password)).toBe(true);
    expect(result).not.toHaveProperty('password');
  });

  it('rejects a duplicate email', async () => {
    repository.findOne.mockResolvedValue({ id: 'u1' });

    await expect(service.create({ email: 'a@example.com', password: 'secret123' })).rejects.toThrow(
      ConflictException,
    );
  });

  it('changes an ordinary role', async () => {
    repository.findOne.mockResolvedValue({ id: 'u1', role: UserRole.USER, password: 'hash' });

    await expect(service.updateRole('u1', { role: UserRole.ADMIN })).resolves.toMatchObject({
      role: UserRole.ADMIN,
    });
  });

  it.each([
    ['demote a super admin', UserRole.SUPER_ADMIN, UserRole.USER],
    ['create a super admin', UserRole.USER, UserRole.SUPER_ADMIN],
  ])('refuses to %s', async (_name, current, next) => {
    repository.findOne.mockResolvedValue({ id: 'u1', role: current });

    await expect(service.updateRole('u1', { role: next })).rejects.toThrow(ForbiddenException);
    expect(repository.save).not.toHaveBeenCalled();
  });
});
