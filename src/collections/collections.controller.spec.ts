import { Test, TestingModule } from '@nestjs/testing';
import { CollectionsController } from './collections.controller';
import { CollectionsService } from './collections.service';
import { BidsService } from '../bids/bids.service';
import { User } from '../users/entities/user.entity';

describe('CollectionsController', () => {
  let controller: CollectionsController;
  let collectionsService: { create: jest.Mock; findAll: jest.Mock; findOne: jest.Mock; update: jest.Mock; remove: jest.Mock };
  let bidsService: { acceptBid: jest.Mock; rejectBid: jest.Mock };

  const mockUser = { id: 'user-1' } as User;

  beforeEach(async () => {
    collectionsService = {
      create: jest.fn().mockResolvedValue({}),
      findAll: jest.fn().mockResolvedValue([]),
      findOne: jest.fn().mockResolvedValue({}),
      update: jest.fn().mockResolvedValue({}),
      remove: jest.fn().mockResolvedValue(undefined),
    };
    bidsService = { acceptBid: jest.fn().mockResolvedValue({}), rejectBid: jest.fn().mockResolvedValue({}) };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CollectionsController],
      providers: [
        { provide: CollectionsService, useValue: collectionsService },
        { provide: BidsService, useValue: bidsService },
      ],
    }).compile();

    controller = module.get<CollectionsController>(CollectionsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('create calls service with user id and dto', async () => {
    const dto = { name: 'Test', startingPrice: 100, endsAt: new Date().toISOString() };
    await controller.create(mockUser, dto as any);
    expect(collectionsService.create).toHaveBeenCalledWith(mockUser.id, dto);
  });

  it('findAll calls service with query', async () => {
    await controller.findAll({} as any);
    expect(collectionsService.findAll).toHaveBeenCalled();
  });

  it('findOne calls service with id', async () => {
    await controller.findOne('col-1');
    expect(collectionsService.findOne).toHaveBeenCalledWith('col-1');
  });

  it('update calls service with id, user id and dto', async () => {
    await controller.update('col-1', mockUser, { name: 'Updated' } as any);
    expect(collectionsService.update).toHaveBeenCalledWith('col-1', mockUser.id, expect.any(Object));
  });

  it('remove calls service with id and user id', async () => {
    await controller.remove('col-1', mockUser);
    expect(collectionsService.remove).toHaveBeenCalledWith('col-1', mockUser.id);
  });

  it('acceptBid calls bidsService.acceptBid', async () => {
    await controller.acceptBid('col-1', 'bid-1', mockUser);
    expect(bidsService.acceptBid).toHaveBeenCalledWith('col-1', 'bid-1', mockUser.id);
  });

  it('rejectBid calls bidsService.rejectBid', async () => {
    await controller.rejectBid('col-1', 'bid-1', mockUser);
    expect(bidsService.rejectBid).toHaveBeenCalledWith('col-1', 'bid-1', mockUser.id);
  });
});
