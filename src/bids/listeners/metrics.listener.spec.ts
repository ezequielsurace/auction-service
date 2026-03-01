import { Test, TestingModule } from '@nestjs/testing';
import { WINSTON_MODULE_PROVIDER } from 'nest-winston';
import { MetricsListener } from './metrics.listener';

describe('MetricsListener', () => {
  let listener: MetricsListener;
  let logger: { info: jest.Mock };

  beforeEach(async () => {
    logger = { info: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MetricsListener,
        { provide: WINSTON_MODULE_PROVIDER, useValue: logger },
      ],
    }).compile();

    listener = module.get<MetricsListener>(MetricsListener);
  });

  it('should be defined', () => {
    expect(listener).toBeDefined();
  });

  describe('handleBidCreated', () => {
    it('increments and logs count for collection', () => {
      listener.handleBidCreated({ collectionId: 'col-1' });
      listener.handleBidCreated({ collectionId: 'col-1' });
      expect(MetricsListener.getBidsCount('col-1')).toBe(2);
      expect(logger.info).toHaveBeenCalledTimes(2);
      expect(logger.info).toHaveBeenLastCalledWith(
        'metrics.bid.count',
        expect.objectContaining({
          metric: 'bids_per_collection',
          collectionId: 'col-1',
          count: 2,
        }),
      );
    });
  });

  describe('getBidsCount', () => {
    it('returns 0 for unknown collection', () => {
      expect(MetricsListener.getBidsCount('unknown')).toBe(0);
    });
  });
});
