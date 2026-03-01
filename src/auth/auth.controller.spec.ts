import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { User } from '../users/entities/user.entity';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: {
    register: jest.Mock;
    login: jest.Mock;
    getProfile: jest.Mock;
    update: jest.Mock;
  };

  const mockUser = {
    id: 'user-1',
    name: 'Test',
    email: 'test@example.com',
    avatarUrl: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as User;

  const mockAuthResult = {
    access_token: 'jwt-token',
    user: { ...mockUser },
  };

  beforeEach(async () => {
    authService = {
      register: jest.fn().mockResolvedValue(mockAuthResult),
      login: jest.fn().mockResolvedValue(mockAuthResult),
      getProfile: jest.fn().mockResolvedValue(mockUser),
      update: jest.fn().mockResolvedValue(mockUser),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('register', () => {
    it('calls authService.register with dto', async () => {
      const dto = { name: 'Test', email: 'test@example.com', password: 'pass1234' };
      await controller.register(dto as any);
      expect(authService.register).toHaveBeenCalledWith(dto);
    });
  });

  describe('login', () => {
    it('calls authService.login with email and password', async () => {
      const dto = { email: 'test@example.com', password: 'password' };
      await controller.login(dto as any);
      expect(authService.login).toHaveBeenCalledWith(dto.email, dto.password);
    });
  });

  describe('getMe', () => {
    it('calls authService.getProfile with user', async () => {
      await controller.getMe(mockUser);
      expect(authService.getProfile).toHaveBeenCalledWith(mockUser);
    });
  });

  describe('updateMe', () => {
    it('calls authService.update with user and dto', async () => {
      const dto = { name: 'Updated' };
      await controller.updateMe(mockUser, dto as any);
      expect(authService.update).toHaveBeenCalledWith(mockUser, dto);
    });
  });
});
