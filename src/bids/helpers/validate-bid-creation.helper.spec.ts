import { NotFoundException, BadRequestException } from '@nestjs/common';
import { validateBidCreation } from './validate-bid-creation.helper';
import { Collection } from '../../collections/entities/collection.entity';
import { CollectionStatus } from '../../collections/entities/collection-status.enum';

describe('validateBidCreation', () => {
  const collectionId = 'col-1';
  const userId = 'user-2';

  it('throws NotFoundException when collection is null', () => {
    expect(() =>
      validateBidCreation(null, collectionId, userId, 200),
    ).toThrow(NotFoundException);
    expect(() =>
      validateBidCreation(null, collectionId, userId, 200),
    ).toThrow(`Collection ${collectionId} not found`);
  });

  it('throws BadRequestException when collection is not ACTIVE', () => {
    const collection = {
      id: collectionId,
      status: CollectionStatus.ENDED,
      endsAt: new Date(Date.now() + 86400000),
      startingPrice: '100',
      currentHighestBid: '150',
      userId: 'user-1',
    } as Collection;
    expect(() =>
      validateBidCreation(collection, collectionId, userId, 200),
    ).toThrow(BadRequestException);
    expect(() =>
      validateBidCreation(collection, collectionId, userId, 200),
    ).toThrow(/not active/);
  });

  it('throws BadRequestException when auction has ended', () => {
    const collection = {
      id: collectionId,
      status: CollectionStatus.ACTIVE,
      endsAt: new Date(Date.now() - 1000),
      startingPrice: '100',
      currentHighestBid: null,
      userId: 'user-1',
    } as Collection;
    expect(() =>
      validateBidCreation(collection, collectionId, userId, 200),
    ).toThrow(BadRequestException);
    expect(() =>
      validateBidCreation(collection, collectionId, userId, 200),
    ).toThrow('Auction has ended');
  });

  it('throws BadRequestException when price is not greater than current highest', () => {
    const collection = {
      id: collectionId,
      status: CollectionStatus.ACTIVE,
      endsAt: new Date(Date.now() + 86400000),
      startingPrice: '100',
      currentHighestBid: '150',
      userId: 'user-1',
    } as Collection;
    expect(() =>
      validateBidCreation(collection, collectionId, userId, 150),
    ).toThrow(BadRequestException);
    expect(() =>
      validateBidCreation(collection, collectionId, userId, 100),
    ).toThrow(BadRequestException);
  });

  it('throws BadRequestException when price is not greater than starting price (no current bid)', () => {
    const collection = {
      id: collectionId,
      status: CollectionStatus.ACTIVE,
      endsAt: new Date(Date.now() + 86400000),
      startingPrice: '100',
      currentHighestBid: null,
      userId: 'user-1',
    } as Collection;
    expect(() =>
      validateBidCreation(collection, collectionId, userId, 99),
    ).toThrow(BadRequestException);
  });

  it('throws BadRequestException when user is the collection owner', () => {
    const collection = {
      id: collectionId,
      status: CollectionStatus.ACTIVE,
      endsAt: new Date(Date.now() + 86400000),
      startingPrice: '100',
      currentHighestBid: '150',
      userId: 'user-2',
    } as Collection;
    expect(() =>
      validateBidCreation(collection, collectionId, 'user-2', 200),
    ).toThrow(BadRequestException);
    expect(() =>
      validateBidCreation(collection, collectionId, 'user-2', 200),
    ).toThrow(/cannot bid on your own collection/);
  });

  it('does not throw when collection is active, not ended, price > min, and user is not owner', () => {
    const collection = {
      id: collectionId,
      status: CollectionStatus.ACTIVE,
      endsAt: new Date(Date.now() + 86400000),
      startingPrice: '100',
      currentHighestBid: '150',
      userId: 'user-1',
    } as Collection;
    expect(() =>
      validateBidCreation(collection, collectionId, userId, 200),
    ).not.toThrow();
  });
});
