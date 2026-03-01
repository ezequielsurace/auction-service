import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { Inject } from '@nestjs/common';
import { WINSTON_MODULE_PROVIDER } from 'nest-winston';
import { Logger } from 'winston';

const bidsPerCollection = new Map<string, number>();

@Injectable()
export class MetricsListener {
  constructor(
    @Inject(WINSTON_MODULE_PROVIDER)
    private readonly logger: Logger,
  ) { }

  @OnEvent('bid.created')
  handleBidCreated(payload: { collectionId: string }) {
    const count = (bidsPerCollection.get(payload.collectionId) ?? 0) + 1;
    bidsPerCollection.set(payload.collectionId, count);
    this.logger.info('metrics.bid.count', {
      metric: 'bids_per_collection',
      collectionId: payload.collectionId,
      count,
      timestamp: new Date().toISOString(),
    });
  }

  static getBidsCount(collectionId: string): number {
    return bidsPerCollection.get(collectionId) ?? 0;
  }
}
