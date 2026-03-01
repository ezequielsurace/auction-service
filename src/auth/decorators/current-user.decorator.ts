import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { User } from '../../users/entities/user.entity';

/**
 * Resolves the current user (or a property of it) from the request.
 * Exported for unit testing.
 */
export function getCurrentUser(
  data: keyof User | undefined,
  ctx: ExecutionContext,
): User | unknown {
  const request = ctx.switchToHttp().getRequest<{ user: User }>();
  const user = request.user;
  return data ? user[data] : user;
}

export const CurrentUser = createParamDecorator(getCurrentUser);
