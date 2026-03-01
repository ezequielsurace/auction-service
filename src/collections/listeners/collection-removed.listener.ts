import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { OnEvent } from '@nestjs/event-emitter';
import { Repository } from 'typeorm';
import { Bid } from '../../bids/entities/bid.entity';
import { COLLECTION_REMOVED_EVENT } from '../../constants/events.constants';
import type { CollectionRemovedPayload } from '../events/collection.events';

@Injectable()
export class CollectionRemovedListener {
  constructor(
    @InjectRepository(Bid)
    private readonly bidRepository: Repository<Bid>,
  ) { }

  /**
   * Handles the collection removed event.
   * @param payload - The payload of the collection removed event.
   * @returns void
   */
  @OnEvent(COLLECTION_REMOVED_EVENT)
  async handleCollectionRemoved(payload: CollectionRemovedPayload): Promise<void> {
    await this.bidRepository.softDelete({ collectionId: payload.collectionId });
  }
}
