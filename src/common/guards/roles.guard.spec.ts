import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '../enums/user-role.enum';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  const run = (required: UserRole[] | undefined, role: UserRole) => {
    const reflector = { getAllAndOverride: () => required } as unknown as Reflector;
    const context = {
      getHandler: () => undefined,
      getClass: () => undefined,
      switchToHttp: () => ({ getRequest: () => ({ user: { role } }) }),
    } as unknown as ExecutionContext;
    return new RolesGuard(reflector).canActivate(context);
  };

  it('lets anyone through a route without roles', () => {
    expect(run(undefined, UserRole.USER)).toBe(true);
  });

  it.each([
    [UserRole.USER, false],
    [UserRole.ADMIN, true],
    [UserRole.SUPER_ADMIN, true],
  ])('on an admin route, %s passes: %s', (role, expected) => {
    expect(run([UserRole.ADMIN], role)).toBe(expected);
  });

  it('keeps super-admin routes closed to admins', () => {
    expect(run([UserRole.SUPER_ADMIN], UserRole.ADMIN)).toBe(false);
  });
});
