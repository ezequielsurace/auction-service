import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { JwtStrategy } from './jwt.strategy';
import { UsersService } from '../../users/users.service';
import { User } from '../../users/entities/user.entity';

describe('JwtStrategy', () => {
  let strategy: JwtStrategy;
  let usersService: { findOne: jest.Mock };

  const mockUser: User = {
    id: 'user-1',
    name: 'Test',
    email: 'test@example.com',
    avatarUrl: null,
    passwordHash: 'hash',
    createdAt: new Date(),
    updatedAt: new Date(),
  } as User;

  beforeEach(async () => {
    usersService = { findOne: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtStrategy,
        { provide: UsersService, useValue: usersService },
      ],
    }).compile();

    strategy = module.get<JwtStrategy>(JwtStrategy);
  });

  it('should be defined', () => {
    expect(strategy).toBeDefined();
  });

  describe('validate', () => {
    it('returns user when usersService.findOne finds one', async () => {
      usersService.findOne.mockResolvedValue(mockUser);
      const payload = { sub: 'user-1', email: 'test@example.com' };
      const result = await strategy.validate(payload);
      expect(usersService.findOne).toHaveBeenCalledWith('user-1');
      expect(result).toEqual(mockUser);
    });

    it('throws UnauthorizedException when user is not found', async () => {
      usersService.findOne.mockResolvedValue(null);
      const payload = { sub: 'missing', email: 'nope@example.com' };
      await expect(strategy.validate(payload)).rejects.toThrow(UnauthorizedException);
      expect(usersService.findOne).toHaveBeenCalledWith('missing');
    });
  });
});
