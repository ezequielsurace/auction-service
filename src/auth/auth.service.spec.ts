import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';

describe('AuthService', () => {
  let service: AuthService;
  let usersService: { findAll: jest.Mock; validatePassword: jest.Mock; create: jest.Mock; update: jest.Mock };
  let jwtService: { sign: jest.Mock };

  const mockUser = {
    id: 'user-1',
    name: 'Test',
    email: 'test@example.com',
    avatarUrl: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as User;

  beforeEach(async () => {
    usersService = {
      findAll: jest.fn().mockResolvedValue([mockUser]),
      validatePassword: jest.fn().mockResolvedValue(true),
      create: jest.fn().mockResolvedValue(mockUser),
      update: jest.fn().mockResolvedValue(mockUser),
    };
    jwtService = { sign: jest.fn().mockReturnValue('jwt-token') };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateUser', () => {
    it('returns user when credentials are valid', async () => {
      const result = await service.validateUser('test@example.com', 'password');
      expect(result).toEqual(mockUser);
      expect(usersService.findAll).toHaveBeenCalledWith({ email: 'test@example.com' });
      expect(usersService.validatePassword).toHaveBeenCalledWith(mockUser, 'password');
    });

    it('returns null when user not found', async () => {
      usersService.findAll.mockResolvedValue([]);
      const result = await service.validateUser('unknown@example.com', 'password');
      expect(result).toBeNull();
    });

    it('returns null when password invalid', async () => {
      usersService.validatePassword.mockResolvedValue(false);
      const result = await service.validateUser('test@example.com', 'wrong');
      expect(result).toBeNull();
    });
  });

  describe('login', () => {
    it('returns access_token and user when credentials valid', async () => {
      const result = await service.login('test@example.com', 'password');
      expect(result.access_token).toBe('jwt-token');
      expect(result.user).toBeDefined();
      expect(jwtService.sign).toHaveBeenCalledWith({ sub: mockUser.id, email: mockUser.email });
    });

    it('throws UnauthorizedException when credentials invalid', async () => {
      usersService.findAll.mockResolvedValue([]);
      await expect(service.login('unknown@example.com', 'password')).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('register', () => {
    it('creates user and returns access_token and user', async () => {
      const dto = { name: 'New', email: 'new@example.com', password: 'pass1234' };
      const result = await service.register(dto);
      expect(usersService.create).toHaveBeenCalledWith(dto);
      expect(result.access_token).toBe('jwt-token');
    });
  });

  describe('getProfile', () => {
    it('returns user profile shape', async () => {
      const result = await service.getProfile(mockUser);
      expect(result.id).toBe(mockUser.id);
      expect(result.name).toBe(mockUser.name);
      expect(result.email).toBe(mockUser.email);
    });
  });
});
