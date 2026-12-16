import {CallHandler, ExecutionContext, Injectable, NestInterceptor,} from '@nestjs/common';
import {Observable} from 'rxjs';

@Injectable()
export class UserContextInterceptor implements NestInterceptor {
  constructor() {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // If user exists in request (set by JWT guard), store it in request context
    if (user) {
	    // Store in a request-scoped property that can be accessed synchronously
      request.userContext = {
	      userId: user.userId,
	      email: user.email,
	      role: user.role,
      };
    }

    // Continue without modifying the observable chain
    return next.handle();
  }
}