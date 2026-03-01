import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CollectionEndedListener } from './collection-ended.listener';
import { Collection } from '../entities/collection.entity';
import { Bid } from '../../bids/entities/bid.entity';
import { CollectionStatus } from '../entities/collection-status.enum';
import { BidStatus } from '../../bids/entities/bid-status.enum';

describe('CollectionEndedListener', () => {
  let listener: CollectionEndedListener;
  let collectionRepository: { findOne: jest.Mock };
  let bidRepository: { findOne: jest.Mock; update: jest.Mock };

  beforeEach(async () => {
    collectionRepository = { findOne: jest.fn() };
    bidRepository = { findOne: jest.fn(), update: jest.fn().mockResolvedValue({ affected: 1 }) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CollectionEndedListener,
        { provide: getRepositoryToken(Collection), useValue: collectionRepository },
        { provide: getRepositoryToken(Bid), useValue: bidRepository },
      ],
    }).compile();

    listener = module.get<CollectionEndedListener>(CollectionEndedListener);
  });

  it('should be defined', () => {
    expect(listener).toBeDefined();
  });

  describe('handleCollectionEnded', () => {
    it('returns early when collection not found', async () => {
      collectionRepository.findOne.mockResolvedValue(null);
      await listener.handleCollectionEnded({ collectionId: 'col-1' });
      expect(bidRepository.findOne).not.toHaveBeenCalled();
    });

    it('accepts pending bid when collection status is ENDED', async () => {
      collectionRepository.findOne.mockResolvedValue({
        id: 'col-1',
        status: CollectionStatus.ENDED,
      });
      bidRepository.findOne.mockResolvedValue({
        id: 'bid-1',
        collectionId: 'col-1',
        status: BidStatus.PENDING,
      });
      await listener.handleCollectionEnded({ collectionId: 'col-1' });
      expect(bidRepository.findOne).toHaveBeenCalledWith({
        where: { collectionId: 'col-1', status: BidStatus.PENDING },
        order: { createdAt: 'DESC' },
      });
      expect(bidRepository.update).toHaveBeenCalledWith('bid-1', { status: BidStatus.ACCEPTED });
    });

    it('does not update bid when no pending bid exists', async () => {
      collectionRepository.findOne.mockResolvedValue({
        id: 'col-1',
        status: CollectionStatus.ENDED,
      });
      bidRepository.findOne.mockResolvedValue(null);
      await listener.handleCollectionEnded({ collectionId: 'col-1' });
      expect(bidRepository.update).not.toHaveBeenCalled();
    });

    it('does not accept bid when collection status is CLOSED', async () => {
      collectionRepository.findOne.mockResolvedValue({
        id: 'col-1',
        status: CollectionStatus.CLOSED,
      });
      await listener.handleCollectionEnded({ collectionId: 'col-1' });
      expect(bidRepository.findOne).not.toHaveBeenCalled();
    });
  });
});
