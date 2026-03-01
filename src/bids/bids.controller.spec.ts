import { Test, TestingModule } from '@nestjs/testing';
import { BidsController } from './bids.controller';
import { BidsService } from './bids.service';
import { User } from '../users/entities/user.entity';

describe('BidsController', () => {
  let controller: BidsController;
  let bidsService: {
    create: jest.Mock;
    findAll: jest.Mock;
    findOne: jest.Mock;
    update: jest.Mock;
    remove: jest.Mock;
  };

  const mockUser = { id: 'user-1' } as User;

  beforeEach(async () => {
    bidsService = {
      create: jest.fn().mockResolvedValue({}),
      findAll: jest.fn().mockResolvedValue([]),
      findOne: jest.fn().mockResolvedValue({}),
      update: jest.fn().mockResolvedValue({}),
      remove: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [BidsController],
      providers: [{ provide: BidsService, useValue: bidsService }],
    }).compile();

    controller = module.get<BidsController>(BidsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('calls bidsService.create with user id and dto', async () => {
      const dto = { collectionId: 'col-1', price: 150 };
      await controller.create(mockUser, dto as any);
      expect(bidsService.create).toHaveBeenCalledWith(mockUser.id, dto);
    });
  });

  describe('findAll', () => {
    it('calls bidsService.findAll with query', async () => {
      const query = { collectionId: 'col-1' };
      await controller.findAll(query as any);
      expect(bidsService.findAll).toHaveBeenCalledWith(query);
    });
  });

  describe('findOne', () => {
    it('calls bidsService.findOne with id', async () => {
      await controller.findOne('bid-1');
      expect(bidsService.findOne).toHaveBeenCalledWith('bid-1');
    });
  });

  describe('update', () => {
    it('calls bidsService.update with id, user id and dto', async () => {
      const dto = { price: 200 };
      await controller.update(mockUser, 'bid-1', dto as any);
      expect(bidsService.update).toHaveBeenCalledWith('bid-1', mockUser.id, dto);
    });
  });

  describe('remove', () => {
    it('calls bidsService.remove with id and user id', async () => {
      await controller.remove(mockUser, 'bid-1');
      expect(bidsService.remove).toHaveBeenCalledWith('bid-1', mockUser.id);
    });
  });
});
