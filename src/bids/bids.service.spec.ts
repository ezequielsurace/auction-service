import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { BidsService } from './bids.service';
import { Bid } from './entities/bid.entity';
import { Collection } from '../collections/entities/collection.entity';
import { CollectionStatus } from '../collections/entities/collection-status.enum';
import { BidStatus } from './entities/bid-status.enum';
import { CreateBidDto } from './dto/create-bid.dto';

describe('BidsService', () => {
  let service: BidsService;
  let bidRepository: {
    findOne: jest.Mock;
    save: jest.Mock;
    find: jest.Mock;
    softDelete: jest.Mock;
    merge: jest.Mock;
    createQueryBuilder: jest.Mock;
  };
  let collectionRepository: { findOne: jest.Mock };
  let dataSource: {
    createQueryRunner: jest.Mock;
  };
  let eventEmitter: { emit: jest.Mock };

  const mockQueryRunner = {
    connect: jest.fn(),
    startTransaction: jest.fn(),
    commitTransaction: jest.fn(),
    rollbackTransaction: jest.fn(),
    release: jest.fn(),
    manager: {
      findOne: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
      createQueryBuilder: jest.fn(() => ({
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        execute: jest.fn(),
      })),
    },
  };

  const activeCollection = {
    id: 'col-1',
    userId: 'user-1',
    name: 'Test',
    status: CollectionStatus.ACTIVE,
    startingPrice: '100',
    currentHighestBid: '150',
    endsAt: new Date(Date.now() + 86400000),
  } as Collection;

  const pendingBid = {
    id: 'bid-1',
    collectionId: 'col-1',
    userId: 'user-1',
    price: '200',
    status: BidStatus.PENDING,
  } as Bid;

  const chain = {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    getMany: jest.fn().mockResolvedValue([]),
  };

  beforeEach(async () => {
    chain.leftJoinAndSelect.mockClear();
    chain.orderBy.mockClear();
    chain.andWhere.mockClear();
    chain.getMany.mockClear();
    chain.getMany.mockResolvedValue([]);

    bidRepository = {
      findOne: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      softDelete: jest.fn(),
      merge: jest.fn((entity, partial) => Object.assign(entity, partial)),
      createQueryBuilder: jest.fn(() => chain),
    };
    collectionRepository = { findOne: jest.fn() };
    eventEmitter = { emit: jest.fn() };
    dataSource = {
      createQueryRunner: jest.fn(() => ({
        ...mockQueryRunner,
        manager: { ...mockQueryRunner.manager },
      })),
    };

    Object.keys(mockQueryRunner.manager).forEach((k) => {
      if (typeof mockQueryRunner.manager[k as keyof typeof mockQueryRunner.manager] === 'function') {
        (mockQueryRunner.manager as any)[k].mockClear?.();
      }
    });
    mockQueryRunner.connect.mockResolvedValue(undefined);
    mockQueryRunner.startTransaction.mockResolvedValue(undefined);
    mockQueryRunner.commitTransaction.mockResolvedValue(undefined);
    mockQueryRunner.rollbackTransaction.mockResolvedValue(undefined);
    mockQueryRunner.release.mockResolvedValue(undefined);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BidsService,
        { provide: getRepositoryToken(Bid), useValue: bidRepository },
        { provide: getRepositoryToken(Collection), useValue: collectionRepository },
        { provide: DataSource, useValue: dataSource },
        { provide: EventEmitter2, useValue: eventEmitter },
      ],
    }).compile();

    service = module.get<BidsService>(BidsService);
  });

  describe('create', () => {
    it('should create a bid when collection is active and price is above current highest', async () => {
      const dto: CreateBidDto = { collectionId: 'col-1', price: 200 };
      const userId = 'user-2'; // bidder must differ from collection owner (user-1)
      const savedBid = { ...pendingBid, id: 'new-bid-id', price: '200', userId: 'user-2' };

      const qr = dataSource.createQueryRunner();
      qr.manager.findOne.mockResolvedValue(activeCollection);
      qr.manager.create.mockReturnValue({ ...savedBid });
      qr.manager.save.mockResolvedValue(savedBid);

      const result = await service.create(userId, dto);

      expect(qr.manager.findOne).toHaveBeenCalledWith(Collection, {
        where: { id: 'col-1' },
        lock: { mode: 'pessimistic_write' },
      });
      expect(qr.manager.update).toHaveBeenCalledWith(
        Collection,
        { id: 'col-1' },
        { currentHighestBid: '200' },
      );
      expect(eventEmitter.emit).toHaveBeenCalledWith('bid.created', {
        bidId: savedBid.id,
        collectionId: 'col-1',
        userId: 'user-2',
        price: 200,
      });
      expect(result).toEqual(savedBid);
    });

    it('should create a bid when current_highest_bid is null (use starting_price)', async () => {
      const col = { ...activeCollection, currentHighestBid: null };
      const dto: CreateBidDto = { collectionId: 'col-1', price: 150 };
      const qr = dataSource.createQueryRunner();
      qr.manager.findOne.mockResolvedValue(col);
      qr.manager.create.mockImplementation((_: any, attrs: any) => ({ ...attrs }));
      qr.manager.save.mockResolvedValue({ id: 'bid-new', ...dto, price: '150' });

      await service.create('user-2', dto); // bidder must differ from collection owner (user-1)

      expect(qr.manager.update).toHaveBeenCalledWith(
        Collection,
        { id: 'col-1' },
        { currentHighestBid: '150' },
      );
    });

    it('should throw NotFoundException when collection does not exist', async () => {
      const qr = dataSource.createQueryRunner();
      qr.manager.findOne.mockResolvedValue(null);

      await expect(
        service.create('user-1', { collectionId: 'col-1', price: 200 }),
      ).rejects.toThrow(NotFoundException);
      expect(eventEmitter.emit).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when collection is not active', async () => {
      const qr = dataSource.createQueryRunner();
      qr.manager.findOne.mockResolvedValue({
        ...activeCollection,
        status: CollectionStatus.CLOSED,
      });

      await expect(
        service.create('user-1', { collectionId: 'col-1', price: 200 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when auction has ended', async () => {
      const qr = dataSource.createQueryRunner();
      qr.manager.findOne.mockResolvedValue({
        ...activeCollection,
        endsAt: new Date(Date.now() - 1000),
      });

      await expect(
        service.create('user-1', { collectionId: 'col-1', price: 200 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when price is not above current highest', async () => {
      const qr = dataSource.createQueryRunner();
      qr.manager.findOne.mockResolvedValue(activeCollection);

      await expect(
        service.create('user-1', { collectionId: 'col-1', price: 100 }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('acceptBid', () => {
    it('should accept a bid and close the collection when caller is collection owner', async () => {
      const qr = dataSource.createQueryRunner();
      qr.manager.findOne
        .mockResolvedValueOnce({ ...activeCollection, userId: 'user-1' })
        .mockResolvedValueOnce(pendingBid);
      bidRepository.findOne.mockResolvedValue({
        ...pendingBid,
        status: BidStatus.ACCEPTED,
        user: {},
        collection: {},
      });

      const result = await service.acceptBid('col-1', 'bid-1', 'user-1');

      expect(qr.manager.update).toHaveBeenCalled();
      expect(eventEmitter.emit).toHaveBeenCalledWith('bid.accepted', expect.any(Object));
      expect(result).toBeDefined();
    });

    it('should throw ForbiddenException when caller is not collection owner', async () => {
      const qr = dataSource.createQueryRunner();
      qr.manager.findOne.mockResolvedValueOnce({ ...activeCollection, userId: 'other-owner' });

      await expect(service.acceptBid('col-1', 'bid-1', 'user-1')).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw NotFoundException when collection does not exist', async () => {
      const qr = dataSource.createQueryRunner();
      qr.manager.findOne.mockResolvedValue(null);

      await expect(service.acceptBid('col-1', 'bid-1', 'user-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when bid does not exist for collection', async () => {
      const qr = dataSource.createQueryRunner();
      qr.manager.findOne
        .mockResolvedValueOnce(activeCollection)
        .mockResolvedValueOnce(null);

      await expect(service.acceptBid('col-1', 'bid-1', 'user-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException when bid is not pending', async () => {
      const qr = dataSource.createQueryRunner();
      qr.manager.findOne
        .mockResolvedValueOnce(activeCollection)
        .mockResolvedValueOnce({ ...pendingBid, status: BidStatus.ACCEPTED });

      await expect(service.acceptBid('col-1', 'bid-1', 'user-1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('findAll', () => {
    it('should return bids filtered by collection_id when provided', async () => {
      chain.getMany.mockResolvedValue([pendingBid]);

      const result = await service.findAll({ collectionId: 'col-1' });

      expect(bidRepository.createQueryBuilder).toHaveBeenCalledWith('bid');
      expect(chain.leftJoinAndSelect).toHaveBeenCalled();
      expect(chain.getMany).toHaveBeenCalled();
      expect(result).toEqual([pendingBid]);
    });

    it('should return all bids when collection_id is not provided', async () => {
      chain.getMany.mockResolvedValue([pendingBid]);

      const result = await service.findAll({});

      expect(bidRepository.createQueryBuilder).toHaveBeenCalledWith('bid');
      expect(chain.andWhere).not.toHaveBeenCalled();
      expect(result).toEqual([pendingBid]);
    });
  });

  describe('findOne', () => {
    it('should return bid when found', async () => {
      bidRepository.findOne.mockResolvedValue(pendingBid);

      const result = await service.findOne('bid-1');

      expect(result).toEqual(pendingBid);
    });

    it('should throw NotFoundException when bid not found', async () => {
      bidRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne('bid-1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update pending bid price when caller is bid owner', async () => {
      bidRepository.findOne.mockResolvedValue(pendingBid);
      bidRepository.save.mockImplementation((b) => Promise.resolve({ ...b, price: '250' }));

      const result = await service.update('bid-1', 'user-1', { price: 250 });

      expect(result.price).toBe('250');
      expect(bidRepository.save).toHaveBeenCalled();
    });

    it('should throw BadRequestException when bid is not pending', async () => {
      bidRepository.findOne.mockResolvedValue({
        ...pendingBid,
        status: BidStatus.ACCEPTED,
      });

      await expect(service.update('bid-1', 'user-1', { price: 250 })).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('remove', () => {
    it('should soft-delete pending bid when caller is bid owner', async () => {
      bidRepository.findOne.mockResolvedValue(pendingBid);
      bidRepository.softDelete.mockResolvedValue({ affected: 1 });

      await service.remove('bid-1', 'user-1');

      expect(bidRepository.softDelete).toHaveBeenCalledWith('bid-1');
    });

    it('should throw BadRequestException when bid is not pending', async () => {
      bidRepository.findOne.mockResolvedValue({
        ...pendingBid,
        status: BidStatus.REJECTED,
      });

      await expect(service.remove('bid-1', 'user-1')).rejects.toThrow(BadRequestException);
    });
  });
});
