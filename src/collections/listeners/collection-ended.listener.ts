import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { OnEvent } from '@nestjs/event-emitter';
import { Repository } from 'typeorm';
import { Collection } from '../entities/collection.entity';
import { Bid } from '../../bids/entities/bid.entity';
import { CollectionStatus } from '../entities/collection-status.enum';
import { BidStatus } from '../../bids/entities/bid-status.enum';
import { COLLECTION_ENDED_EVENT } from '../../constants/events.constants';
import type { CollectionEndedPayload } from '../events/collection.events';

@Injectable()
export class CollectionEndedListener {
  constructor(
    @InjectRepository(Collection)
    private readonly collectionRepository: Repository<Collection>,
    @InjectRepository(Bid)
    private readonly bidRepository: Repository<Bid>,
  ) {}

  @OnEvent(COLLECTION_ENDED_EVENT)
  async handleCollectionEnded(payload: CollectionEndedPayload): Promise<void> {
    const collection = await this.collectionRepository.findOne({
      where: { id: payload.collectionId },
      select: ['id', 'status'],
    });
    if (!collection) return;

    // Collection was already updated by the service before emitting. When it ended by time (ENDED), accept the current pending bid as winner.
    if (collection.status === CollectionStatus.ENDED) {
      const pendingBid = await this.bidRepository.findOne({
        where: { collectionId: payload.collectionId, status: BidStatus.PENDING },
        order: { createdAt: 'DESC' },
      });
      if (pendingBid) {
        await this.bidRepository.update(pendingBid.id, { status: BidStatus.ACCEPTED });
      }
    }
  }
}
