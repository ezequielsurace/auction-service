import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { Inject } from '@nestjs/common';
import { WINSTON_MODULE_PROVIDER } from 'nest-winston';
import { Logger } from 'winston';
import { CollectionsService } from '../collections.service';

/**
 * Scheduler for automatic collection status transitions.
 * Runs every second; ends ACTIVE collections whose endsAt has passed via the same
 * PATCH-style path (service update + COLLECTION_ENDED_EVENT).
 */
@Injectable()
export class CollectionsScheduler {
  constructor(
    private readonly collectionsService: CollectionsService,
    @Inject(WINSTON_MODULE_PROVIDER)
    private readonly logger: Logger,
  ) { }

  /**
   * Cron: every second (sec min hour day month dayOfWeek).
   */
  @Cron('* * * * * *')
  async handleCron(): Promise<void> {
    try {
      const updated = await this.collectionsService.endExpiredCollections();
      if (updated > 0) {
        this.logger.info('collection.scheduler.ended', {
          count: updated,
          message: `Automatically ended ${updated} expired collection(s)`,
        });
      }
    } catch (error) {
      this.logger.error('collection.scheduler.ended.error', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
    }
  }
}
