import { Injectable, Scope, Inject, UnauthorizedException } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { UserRole } from '../enums/user-role.enum';

export interface UserContext {
  userId: string;
  email: string;
  role: UserRole;
}

@Injectable({ scope: Scope.REQUEST })
export class UserContextService {
  constructor(@Inject(REQUEST) private readonly request: any) {}

  getUserContext(): UserContext | undefined {
    return this.request.user;
  }

  getUserId(): string {
    const context = this.getUserContext();
    if (!context || !context.userId) {
      throw new UnauthorizedException('User context not found. Make sure you are authenticated.');
    }
    return context.userId;
  }

  getUserRole(): UserRole {
    const context = this.getUserContext();
    if (!context || !context.role) {
      throw new UnauthorizedException('User context not found. Make sure you are authenticated.');
    }
    return context.role;
  }

  getUserEmail(): string {
    const context = this.getUserContext();
    if (!context || !context.email) {
      throw new UnauthorizedException('User context not found. Make sure you are authenticated.');
    }
    return context.email;
  }
}