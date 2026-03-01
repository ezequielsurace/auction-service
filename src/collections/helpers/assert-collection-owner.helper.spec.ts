import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { assertCollectionOwner } from './assert-collection-owner.helper';
import { Repository } from 'typeorm';
import { Collection } from '../entities/collection.entity';

describe('assertCollectionOwner', () => {
  const collectionId = 'col-1';
  const userId = 'user-1';
  let mockRepo: { findOne: jest.Mock };

  beforeEach(() => {
    mockRepo = { findOne: jest.fn() };
  });

  it('throws NotFoundException when collection does not exist', async () => {
    mockRepo.findOne.mockResolvedValue(null);
    await expect(
      assertCollectionOwner(mockRepo as unknown as Repository<Collection>, collectionId, userId),
    ).rejects.toThrow(NotFoundException);
    await expect(
      assertCollectionOwner(mockRepo as unknown as Repository<Collection>, collectionId, userId),
    ).rejects.toThrow(`Collection ${collectionId} not found`);
  });

  it('throws ForbiddenException when user is not the owner', async () => {
    mockRepo.findOne.mockResolvedValue({ id: collectionId, userId: 'other-user' });
    await expect(
      assertCollectionOwner(mockRepo as unknown as Repository<Collection>, collectionId, userId),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      assertCollectionOwner(mockRepo as unknown as Repository<Collection>, collectionId, userId),
    ).rejects.toThrow(/only modify your own collections/);
  });

  it('throws ForbiddenException when collection userId is null', async () => {
    mockRepo.findOne.mockResolvedValue({ id: collectionId, userId: null });
    await expect(
      assertCollectionOwner(mockRepo as unknown as Repository<Collection>, collectionId, userId),
    ).rejects.toThrow(ForbiddenException);
  });

  it('does not throw when user is the owner', async () => {
    mockRepo.findOne.mockResolvedValue({ id: collectionId, userId: 'user-1' });
    await expect(
      assertCollectionOwner(mockRepo as unknown as Repository<Collection>, collectionId, userId),
    ).resolves.toBeUndefined();
  });

  it('calls findOne with correct args', async () => {
    mockRepo.findOne.mockResolvedValue({ id: collectionId, userId });
    await assertCollectionOwner(mockRepo as unknown as Repository<Collection>, collectionId, userId);
    expect(mockRepo.findOne).toHaveBeenCalledWith({
      where: { id: collectionId },
      select: ['id', 'userId'],
    });
  });
});
