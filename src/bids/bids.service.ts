import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Bid } from './entities/bid.entity';
import { Collection } from '../collections/entities/collection.entity';
import { CollectionStatus } from '../collections/entities/collection-status.enum';
import { BidStatus } from './entities/bid-status.enum';
import { CreateBidDto } from './dto/create-bid.dto';
import { UpdateBidDto } from './dto/update-bid.dto';
import type { BidQueryDto } from './dto/bid-query.dto';
import { BID_QUERY_FILTERS } from './filters/bid-query.filters';
import { applyQueryFilters } from '../common/database/query-filter.helper';
import { validateBidCreation } from './helpers/validate-bid-creation.helper';

@Injectable()
export class BidsService {
  private readonly logger = new Logger(BidsService.name);

  constructor(
    @InjectRepository(Bid)
    private readonly bidRepository: Repository<Bid>,
    @InjectRepository(Collection)
    private readonly collectionRepository: Repository<Collection>,
    private readonly dataSource: DataSource,
    private readonly eventEmitter: EventEmitter2,
  ) { }

  /**
   * Creates a bid.
   * @param userId - The id of the user creating the bid.
   * @param dto - The data to create the bid with.
   * @returns The created bid.
   */
  async create(userId: string, dto: CreateBidDto): Promise<Bid> {
    const { collectionId, price } = dto;
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const collection = await queryRunner.manager.findOne(Collection, {
        where: { id: collectionId },
        lock: { mode: 'pessimistic_write' },
      });

      validateBidCreation(collection, collectionId, userId, price);

      const bid = queryRunner.manager.create(Bid, {
        collectionId,
        userId,
        price: String(price),
        status: BidStatus.PENDING,
      });
      const savedBid = await queryRunner.manager.save(Bid, bid);

      await queryRunner.manager.update(
        Collection,
        { id: collectionId },
        { currentHighestBid: String(price) },
      );

      await queryRunner.manager
        .createQueryBuilder()
        .update(Bid)
        .set({ status: BidStatus.REJECTED })
        .where('collection_id = :collectionId', { collectionId })
        .andWhere('id != :bidId', { bidId: savedBid.id })
        .andWhere('status = :status', { status: BidStatus.PENDING })
        .execute();

      await queryRunner.commitTransaction();

      this.eventEmitter.emit('bid.created', {
        bidId: savedBid.id,
        collectionId: savedBid.collectionId,
        userId: savedBid.userId,
        price,
      });

      return savedBid;
    } catch (err) {
      await queryRunner.rollbackTransaction();
      this.logger.error(`create bid failed: ${err instanceof Error ? err.message : err}`, err instanceof Error ? err.stack : undefined);
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Finds all bids.
   * @param query - The query to find the bids.
   * @returns The bids.
   */
  async findAll(query: BidQueryDto): Promise<Bid[]> {
    try {
      const qb = this.bidRepository
        .createQueryBuilder('bid')
        .leftJoinAndSelect('bid.user', 'user')
        .leftJoinAndSelect('bid.collection', 'collection')
        .orderBy('bid.createdAt', 'DESC');

      applyQueryFilters<BidQueryDto>(qb, query, BID_QUERY_FILTERS);
      return qb.getMany();
    } catch (err) {
      this.logger.error(`findAll failed: ${err instanceof Error ? err.message : err}`, err instanceof Error ? err.stack : undefined);
      throw err;
    }
  }

  /**
   * Finds a bid by id.
   * @param id - The id of the bid to find.
   * @returns The bid.
   */
  async findOne(id: string): Promise<Bid> {
    try {
      const bid = await this.bidRepository.findOne({
        where: { id },
        relations: ['user', 'collection'],
      });
      if (!bid) {
        throw new NotFoundException(`Bid ${id} not found`);
      }
      return bid;
    } catch (err) {
      this.logger.error(`findOne failed: ${err instanceof Error ? err.message : err}`, err instanceof Error ? err.stack : undefined);
      throw err;
    }
  }

  /**
   * Updates a bid.
   * @param id - The id of the bid to update.
   * @param userId - The id of the user updating the bid.
   * @param dto - The data to update the bid with.
   * @returns The updated bid.
   */
  async update(id: string, userId: string, dto: UpdateBidDto): Promise<Bid> {
    try {
      const bid = await this.findOne(id);
      if (bid.userId !== userId) {
        throw new ForbiddenException('You can only update your own bids');
      }
      if (bid.status !== BidStatus.PENDING) {
        throw new BadRequestException('Only pending bids can be updated');
      }
      const partial: Partial<Bid> = {};
      if (dto.price !== undefined) partial.price = String(dto.price);
      this.bidRepository.merge(bid, partial);
      return this.bidRepository.save(bid);
    } catch (err) {
      this.logger.error(`update failed: ${err instanceof Error ? err.message : err}`, err instanceof Error ? err.stack : undefined);
      throw err;
    }
  }

  /**
   * Removes a bid.
   * @param id - The id of the bid to remove.
   * @param userId - The id of the user removing the bid.
   * @returns void
   */
  async remove(id: string, userId: string): Promise<void> {
    try {
      const bid = await this.findOne(id);
      if (bid.userId !== userId) {
        throw new ForbiddenException('You can only delete your own bids');
      }
      if (bid.status !== BidStatus.PENDING) {
        throw new BadRequestException('Only pending bids can be deleted');
      }
      await this.bidRepository.softDelete(id);
    } catch (err) {
      this.logger.error(`remove failed: ${err instanceof Error ? err.message : err}`, err instanceof Error ? err.stack : undefined);
      throw err;
    }
  }

  /**
   * Accepts a bid.
   * @param collectionId - The id of the collection accepting the bid.
   * @param bidId - The id of the bid accepting.
   * @param ownerId - The id of the owner of the collection.
   * @returns The accepted bid.
   */
  async acceptBid(collectionId: string, bidId: string, ownerId: string): Promise<Bid> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const collection = await queryRunner.manager.findOne(Collection, {
        where: { id: collectionId },
        select: ['id', 'userId'],
        lock: { mode: 'pessimistic_write' },
      });

      if (!collection) {
        throw new NotFoundException(`Collection ${collectionId} not found`);
      }
      if (collection.userId == null || collection.userId !== ownerId) {
        throw new ForbiddenException('Only the collection owner can accept a bid');
      }

      const bid = await queryRunner.manager.findOne(Bid, {
        where: { id: bidId, collectionId },
      });

      if (!bid) {
        throw new NotFoundException(
          `Bid ${bidId} not found for collection ${collectionId}`,
        );
      }
      if (bid.status !== BidStatus.PENDING) {
        throw new BadRequestException(
          `Bid is not pending (status: ${bid.status})`,
        );
      }

      await queryRunner.manager
        .createQueryBuilder()
        .update(Bid)
        .set({ status: BidStatus.REJECTED })
        .where('collection_id = :collectionId', { collectionId })
        .andWhere('id != :bidId', { bidId })
        .execute();
      await queryRunner.manager.update(Bid, { id: bidId }, { status: BidStatus.ACCEPTED });
      await queryRunner.manager.update(Collection, { id: collectionId }, { status: CollectionStatus.CLOSED });

      await queryRunner.commitTransaction();

      const acceptedBid = await this.bidRepository.findOne({
        where: { id: bidId },
        relations: ['user', 'collection'],
      });
      if (!acceptedBid) throw new NotFoundException('Bid not found after accept');

      this.eventEmitter.emit('bid.accepted', {
        bidId: acceptedBid.id,
        collectionId: acceptedBid.collectionId,
        userId: acceptedBid.userId,
        price: parseFloat(acceptedBid.price),
      });

      return acceptedBid;
    } catch (err) {
      await queryRunner.rollbackTransaction();
      this.logger.error(`acceptBid failed: ${err instanceof Error ? err.message : err}`, err instanceof Error ? err.stack : undefined);
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Rejects a bid.
   * @param collectionId - The id of the collection rejecting the bid.
   * @param bidId - The id of the bid rejecting.
   * @param ownerId - The id of the owner of the collection.
   * @returns The rejected bid.
   */
  async rejectBid(collectionId: string, bidId: string, ownerId: string): Promise<Bid> {
    try {
      const collection = await this.collectionRepository.findOne({
        where: { id: collectionId },
        select: ['id', 'userId'],
      });
      if (!collection) {
        throw new NotFoundException(`Collection ${collectionId} not found`);
      }
      if (collection.userId == null || collection.userId !== ownerId) {
        throw new ForbiddenException('Only the collection owner can reject a bid');
      }

      const bid = await this.bidRepository.findOne({
        where: { id: bidId, collectionId },
        relations: ['user', 'collection'],
      });
      if (!bid) {
        throw new NotFoundException(
          `Bid ${bidId} not found for collection ${collectionId}`,
        );
      }
      if (bid.status !== BidStatus.PENDING) {
        throw new BadRequestException(
          `Bid is not pending (status: ${bid.status})`,
        );
      }

      await this.bidRepository.update(bidId, { status: BidStatus.REJECTED });
      return this.bidRepository.findOne({
        where: { id: bidId },
        relations: ['user', 'collection'],
      }) as Promise<Bid>;
    } catch (err) {
      this.logger.error(`rejectBid failed: ${err instanceof Error ? err.message : err}`, err instanceof Error ? err.stack : undefined);
      throw err;
    }
  }
}
