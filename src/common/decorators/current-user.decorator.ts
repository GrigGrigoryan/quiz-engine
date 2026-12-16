import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UserRole } from '../enums/user-role.enum';

export interface AuthUser {
  userId: string;
  email: string;
  role: UserRole;
}

/** The user that JwtStrategy put on the request. */
export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  return context.switchToHttp().getRequest<{ user: AuthUser }>().user;
});

export function isStaff(user: AuthUser): boolean {
  return user.role === UserRole.ADMIN || user.role === UserRole.SUPER_ADMIN;
}
