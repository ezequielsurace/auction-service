import { Inject, Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { WINSTON_MODULE_PROVIDER } from 'nest-winston';
import { Logger } from 'winston';
import type { BidEventPayload } from '../types/bid-event-payload';

@Injectable()
export class LoggingListener {
  constructor(
    @Inject(WINSTON_MODULE_PROVIDER)
    private readonly logger: Logger,
  ) {}

  private logBidEvent(event: string, payload: BidEventPayload): void {
    this.logger.info(event, {
      event,
      ...payload,
      timestamp: new Date().toISOString(),
    });
  }

  @OnEvent('bid.created')
  handleBidCreated(payload: BidEventPayload): void {
    this.logBidEvent('bid.created', payload);
  }

  @OnEvent('bid.accepted')
  handleBidAccepted(payload: BidEventPayload): void {
    this.logBidEvent('bid.accepted', payload);
  }
}
