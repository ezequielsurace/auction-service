import { Test, TestingModule } from '@nestjs/testing';
import { CollectionsScheduler } from './collections.scheduler';
import { CollectionsService } from '../collections.service';
import { WINSTON_MODULE_PROVIDER } from 'nest-winston';

describe('CollectionsScheduler', () => {
  let scheduler: CollectionsScheduler;
  let collectionsService: { endExpiredCollections: jest.Mock };
  let logger: { info: jest.Mock; error: jest.Mock };

  beforeEach(async () => {
    collectionsService = { endExpiredCollections: jest.fn().mockResolvedValue(0) };
    logger = { info: jest.fn(), error: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CollectionsScheduler,
        { provide: CollectionsService, useValue: collectionsService },
        { provide: WINSTON_MODULE_PROVIDER, useValue: logger },
      ],
    }).compile();

    scheduler = module.get(CollectionsScheduler);
  });

  it('calls collectionsService.endExpiredCollections()', async () => {
    await scheduler.handleCron();
    expect(collectionsService.endExpiredCollections).toHaveBeenCalledTimes(1);
  });

  it('logs count when updated > 0', async () => {
    collectionsService.endExpiredCollections.mockResolvedValue(3);
    await scheduler.handleCron();
    expect(logger.info).toHaveBeenCalledWith('collection.scheduler.ended', {
      count: 3,
      message: 'Automatically ended 3 expired collection(s)',
    });
  });

  it('does not log info when updated is 0', async () => {
    await scheduler.handleCron();
    expect(logger.info).not.toHaveBeenCalled();
  });

  it('logs error and does not rethrow when service throws', async () => {
    collectionsService.endExpiredCollections.mockRejectedValue(new Error('DB error'));
    await expect(scheduler.handleCron()).resolves.toBeUndefined();
    expect(logger.error).toHaveBeenCalledWith(
      'collection.scheduler.ended.error',
      expect.objectContaining({ error: 'DB error' }),
    );
  });
});
