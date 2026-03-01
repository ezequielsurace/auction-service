import { NotFoundException, BadRequestException } from '@nestjs/common';
import { Collection } from '../../collections/entities/collection.entity';
import { CollectionStatus } from '../../collections/entities/collection-status.enum';

/**
 * Validates that a bid can be placed on the collection.
 * @throws NotFoundException if collection is missing
 * @throws BadRequestException if collection is not active, auction ended, price too low, or user is the owner
 */
export function validateBidCreation(
  collection: Collection | null,
  collectionId: string,
  userId: string,
  price: number,
): void {
  if (!collection) {
    throw new NotFoundException(`Collection ${collectionId} not found`);
  }
  if (collection.status !== CollectionStatus.ACTIVE) {
    throw new BadRequestException(
      `Collection is not active (status: ${collection.status})`,
    );
  }
  if (new Date() >= new Date(collection.endsAt)) {
    throw new BadRequestException('Auction has ended');
  }

  const minPrice = collection.currentHighestBid
    ? parseFloat(collection.currentHighestBid)
    : parseFloat(collection.startingPrice);
  if (price <= minPrice) {
    throw new BadRequestException(
      `Bid must be greater than ${minPrice} (current highest or starting price)`,
    );
  }

  if (collection.userId === userId) {
    throw new BadRequestException('You cannot bid on your own collection');
  }
}
