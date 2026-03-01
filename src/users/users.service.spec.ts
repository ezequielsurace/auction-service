import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service';
import { User } from './entities/user.entity';

jest.mock('../common/database/query-filter.helper', () => ({
  applyQueryFilters: jest.fn(),
}));

describe('UsersService', () => {
  let service: UsersService;
  let userRepository: {
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    update: jest.Mock;
    createQueryBuilder: jest.Mock;
  };

  const mockUser = {
    id: 'user-1',
    name: 'Test',
    email: 'test@example.com',
    avatarUrl: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as User;

  beforeEach(async () => {
    const chain = {
      orderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([]),
    };
    userRepository = {
      findOne: jest.fn(),
      create: jest.fn((dto) => ({ ...dto, id: 'new-id' })),
      save: jest.fn((entity) => Promise.resolve({ ...entity })),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
      createQueryBuilder: jest.fn(() => chain),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(User), useValue: userRepository },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('creates and returns user when email is unique', async () => {
      userRepository.findOne.mockResolvedValue(null);
      userRepository.save.mockImplementation((u) => Promise.resolve({ ...u, id: 'user-1' }));
      const dto = { name: 'Test', email: 'test@example.com', password: 'password123' };
      const result = await service.create(dto);
      expect(userRepository.findOne).toHaveBeenCalledWith({ where: { email: dto.email } });
      expect(userRepository.create).toHaveBeenCalled();
      expect(userRepository.save).toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('throws ConflictException when email already registered', async () => {
      userRepository.findOne.mockResolvedValue(mockUser);
      const dto = { name: 'Test', email: 'test@example.com', password: 'password123' };
      await expect(service.create(dto)).rejects.toThrow(ConflictException);
      await expect(service.create(dto)).rejects.toThrow('Email already registered');
    });
  });

  describe('update', () => {
    it('throws NotFoundException when user not found', async () => {
      userRepository.findOne.mockResolvedValue(null);
      await expect(
        service.update('user-1', { name: 'New' }),
      ).rejects.toThrow(NotFoundException);
      await expect(service.update('user-1', { name: 'New' })).rejects.toThrow('User not found');
    });

    it('updates and returns user', async () => {
      userRepository.findOne
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce({ ...mockUser, name: 'Updated' });
      const result = await service.update('user-1', { name: 'Updated' });
      expect(userRepository.update).toHaveBeenCalledWith('user-1', expect.any(Object));
      expect(result).toBeDefined();
    });
  });

  describe('findAll', () => {
    it('returns users from query builder', async () => {
      const users = [mockUser];
      const getMany = jest.fn().mockResolvedValue(users);
      userRepository.createQueryBuilder.mockReturnValue({
        orderBy: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany,
      });
      const result = await service.findAll({});
      expect(result).toEqual(users);
      expect(userRepository.createQueryBuilder).toHaveBeenCalledWith('user');
    });
  });

  describe('findOne', () => {
    it('returns user when found', async () => {
      userRepository.findOne.mockResolvedValue(mockUser);
      const result = await service.findOne('user-1');
      expect(result).toEqual(mockUser);
    });

    it('returns null when not found', async () => {
      userRepository.findOne.mockResolvedValue(null);
      const result = await service.findOne('missing');
      expect(result).toBeNull();
    });
  });
});
