import { ExecutionContext } from '@nestjs/common';
import { getCurrentUser } from './current-user.decorator';
import { User } from '../../users/entities/user.entity';

describe('getCurrentUser (CurrentUser decorator factory)', () => {
  const mockUser: User = {
    id: 'user-1',
    name: 'Test User',
    email: 'test@example.com',
    avatarUrl: null,
    passwordHash: 'hash',
    createdAt: new Date(),
    updatedAt: new Date(),
  } as User;

  const createMockContext = (user: User): ExecutionContext => {
    return {
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    } as unknown as ExecutionContext;
  };

  it('returns the full user when data is undefined', () => {
    const ctx = createMockContext(mockUser);
    const result = getCurrentUser(undefined, ctx);
    expect(result).toEqual(mockUser);
  });

  it('returns the user property when data is a key of User', () => {
    const ctx = createMockContext(mockUser);
    expect(getCurrentUser('id', ctx)).toBe('user-1');
    expect(getCurrentUser('email', ctx)).toBe('test@example.com');
    expect(getCurrentUser('name', ctx)).toBe('Test User');
    expect(getCurrentUser('avatarUrl', ctx)).toBeNull();
  });
});
