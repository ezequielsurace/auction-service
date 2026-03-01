import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { CollectionsService } from './collections.service';
import { Collection } from './entities/collection.entity';
import { CollectionStatus } from './entities/collection-status.enum';

jest.mock('./helpers/assert-collection-owner.helper', () => ({
  assertCollectionOwner: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../common/database/query-filter.helper', () => ({
  applyQueryFilters: jest.fn(),
}));

describe('CollectionsService', () => {
  let service: CollectionsService;
  let collectionRepository: {
    create: jest.Mock;
    save: jest.Mock;
    find: jest.Mock;
    findOne: jest.Mock;
    update: jest.Mock;
    softDelete: jest.Mock;
    createQueryBuilder: jest.Mock;
  };
  let eventEmitter: { emit: jest.Mock };

  const mockCollection = {
    id: 'col-1',
    userId: 'user-1',
    name: 'Test',
    status: CollectionStatus.ACTIVE,
    startingPrice: '100',
    currentHighestBid: null,
    endsAt: new Date(Date.now() + 86400000),
  } as Collection;

  beforeEach(async () => {
    const chain = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([]),
    };
    collectionRepository = {
      create: jest.fn((dto) => dto),
      save: jest.fn((c) => Promise.resolve({ ...c, id: 'col-1' })),
      find: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
      softDelete: jest.fn().mockResolvedValue({ affected: 1 }),
      createQueryBuilder: jest.fn(() => chain),
    };
    eventEmitter = { emit: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CollectionsService,
        { provide: getRepositoryToken(Collection), useValue: collectionRepository },
        { provide: EventEmitter2, useValue: eventEmitter },
      ],
    }).compile();

    service = module.get<CollectionsService>(CollectionsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('creates and returns collection', async () => {
      const dto = {
        name: 'Test',
        description: 'Desc',
        startingPrice: 100,
        endsAt: new Date().toISOString(),
      };
      const result = await service.create('user-1', dto as any);
      expect(collectionRepository.create).toHaveBeenCalled();
      expect(collectionRepository.save).toHaveBeenCalled();
      expect(result).toBeDefined();
    });
  });

  describe('findOne', () => {
    it('throws NotFoundException when collection not found', async () => {
      collectionRepository.findOne.mockResolvedValue(null);
      await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
      await expect(service.findOne('missing')).rejects.toThrow('Collection missing not found');
    });

    it('returns collection when found', async () => {
      collectionRepository.findOne.mockResolvedValue(mockCollection);
      const result = await service.findOne('col-1');
      expect(result).toEqual(mockCollection);
    });
  });

  describe('update', () => {
    it('emits COLLECTION_ENDED_EVENT and returns updated collection', async () => {
      const { assertCollectionOwner } = require('./helpers/assert-collection-owner.helper');
      collectionRepository.findOne.mockResolvedValue(mockCollection);
      collectionRepository.update.mockResolvedValue({ affected: 1 });
      const chain = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([{ ...mockCollection, name: 'Updated' }]),
      };
      collectionRepository.createQueryBuilder.mockReturnValue(chain);
      const result = await service.update('col-1', 'user-1', { name: 'Updated' } as any);
      expect(assertCollectionOwner).toHaveBeenCalled();
      expect(eventEmitter.emit).toHaveBeenCalled();
      expect(result).toBeDefined();
    });
  });

  describe('remove', () => {
    it('emits COLLECTION_REMOVED_EVENT and soft-deletes collection', async () => {
      const { assertCollectionOwner } = require('./helpers/assert-collection-owner.helper');
      await service.remove('col-1', 'user-1');
      expect(assertCollectionOwner).toHaveBeenCalled();
      expect(eventEmitter.emit).toHaveBeenCalledWith(expect.any(String), { collectionId: 'col-1' });
      expect(collectionRepository.softDelete).toHaveBeenCalledWith('col-1');
    });

    it('throws NotFoundException when collection not found', async () => {
      collectionRepository.softDelete.mockResolvedValue({ affected: 0 });
      await expect(service.remove('col-1', 'user-1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('endExpiredCollections', () => {
    it('returns 0 when no expired collections', async () => {
      collectionRepository.find.mockResolvedValue([]);
      const result = await service.endExpiredCollections();
      expect(result).toBe(0);
      expect(eventEmitter.emit).not.toHaveBeenCalled();
    });

    it('updates expired collections and emits event', async () => {
      collectionRepository.find.mockResolvedValue([{ id: 'col-1' }]);
      const result = await service.endExpiredCollections();
      expect(result).toBe(1);
      expect(collectionRepository.update).toHaveBeenCalledWith('col-1', expect.any(Object));
      expect(eventEmitter.emit).toHaveBeenCalledWith(expect.any(String), { collectionId: 'col-1' });
    });
  });
});
