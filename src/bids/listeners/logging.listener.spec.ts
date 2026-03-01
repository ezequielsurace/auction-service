import { Test, TestingModule } from '@nestjs/testing';
import { WINSTON_MODULE_PROVIDER } from 'nest-winston';
import { LoggingListener } from './logging.listener';

describe('LoggingListener', () => {
  let listener: LoggingListener;
  let logger: { info: jest.Mock };

  beforeEach(async () => {
    logger = { info: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LoggingListener,
        { provide: WINSTON_MODULE_PROVIDER, useValue: logger },
      ],
    }).compile();

    listener = module.get<LoggingListener>(LoggingListener);
  });

  it('should be defined', () => {
    expect(listener).toBeDefined();
  });

  describe('handleBidCreated', () => {
    it('logs bid.created with payload', () => {
      const payload = {
        bidId: 'bid-1',
        collectionId: 'col-1',
        userId: 'user-1',
        price: 100,
      };
      listener.handleBidCreated(payload);
      expect(logger.info).toHaveBeenCalledWith(
        'bid.created',
        expect.objectContaining({
          event: 'bid.created',
          bidId: payload.bidId,
          collectionId: payload.collectionId,
          userId: payload.userId,
          price: payload.price,
        }),
      );
    });
  });

  describe('handleBidAccepted', () => {
    it('logs bid.accepted with payload', () => {
      const payload = {
        bidId: 'bid-1',
        collectionId: 'col-1',
        userId: 'user-1',
        price: 100,
      };
      listener.handleBidAccepted(payload);
      expect(logger.info).toHaveBeenCalledWith(
        'bid.accepted',
        expect.objectContaining({
          event: 'bid.accepted',
          bidId: payload.bidId,
          collectionId: payload.collectionId,
          userId: payload.userId,
          price: payload.price,
        }),
      );
    });
  });
});
