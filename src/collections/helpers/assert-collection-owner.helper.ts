import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Collection } from '../entities/collection.entity';

/**
 * Asserts that the user is the owner of the collection.
 * @throws NotFoundException if collection does not exist
 * @throws ForbiddenException if user is not the collection owner
 */
export async function assertCollectionOwner(
  collectionRepository: Repository<Collection>,
  collectionId: string,
  userId: string,
): Promise<void> {
  const collection = await collectionRepository.findOne({
    where: { id: collectionId },
    select: ['id', 'userId'],
  });
  if (!collection) {
    throw new NotFoundException(`Collection ${collectionId} not found`);
  }
  if (collection.userId == null || collection.userId !== userId) {
    throw new ForbiddenException('You can only modify your own collections');
  }
}
