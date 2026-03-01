import { Injectable, Logger, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Repository, LessThanOrEqual } from 'typeorm';
import { Collection } from './entities/collection.entity';
import { CollectionStatus } from './entities/collection-status.enum';
import { CreateCollectionDto } from './dto/create-collection.dto';
import { UpdateCollectionDto } from './dto/update-collection.dto';
import { CollectionQueryDto } from './dto/collection-query.dto';
import { COLLECTION_ENDED_EVENT, COLLECTION_REMOVED_EVENT } from '../constants/events.constants';
import { COLLECTION_QUERY_FILTERS } from './filters/collection-query.filters';
import { applyQueryFilters } from '../common/database/query-filter.helper';
import { assertCollectionOwner } from './helpers/assert-collection-owner.helper';

@Injectable()
export class CollectionsService {
  private readonly logger = new Logger(CollectionsService.name);

  constructor(
    @InjectRepository(Collection)
    private readonly collectionRepository: Repository<Collection>,
    private readonly eventEmitter: EventEmitter2,
  ) { }

  /**
   * Creates a collection.
   * @param userId - The id of the user creating the collection.
   * @param dto - The data to create the collection with.
   * @returns The created collection.
   */
  async create(userId: string, dto: CreateCollectionDto): Promise<Collection> {
    try {
      const collection = this.collectionRepository.create({
        userId,
        name: dto.name,
        description: dto.description ?? null,
        imageUrl: dto.imageUrl ?? null,
        quantity: dto.quantity ?? 0,
        startingPrice: String(dto.startingPrice),
        status: CollectionStatus.ACTIVE,
        endsAt: new Date(dto.endsAt),
      });
      return this.collectionRepository.save(collection);
    } catch (err) {
      this.logger.error(`create failed: ${err instanceof Error ? err.message : err}`, err instanceof Error ? err.stack : undefined);
      throw err;
    }
  }

  /**
   * Finds all collections.
   * @param query - The query to find the collections.
   * @returns The collections.
   */
  async findAll(query: CollectionQueryDto): Promise<Collection[]> {
    try {
      const qb = this.collectionRepository
        .createQueryBuilder('collection')
        .leftJoinAndSelect('collection.user', 'owner')
        .leftJoinAndSelect('collection.bids', 'bids')
        .leftJoinAndSelect('bids.user', 'bidUser')
        .orderBy('collection.createdAt', 'DESC');

      applyQueryFilters<CollectionQueryDto>(qb, query, COLLECTION_QUERY_FILTERS);
      return qb.getMany();
    } catch (err) {
      this.logger.error(`findAll failed: ${err instanceof Error ? err.message : err}`, err instanceof Error ? err.stack : undefined);
      throw err;
    }
  }

  /**
   * Finds a collection by id.
   * @param id - The id of the collection to find.
   * @returns The collection.
   */
  async findOne(id: string): Promise<Collection> {
    try {
      const collection = await this.collectionRepository.findOne({
        where: { id },
        relations: ['user', 'bids', 'bids.user'],
      });
      if (!collection) {
        throw new NotFoundException(`Collection ${id} not found`);
      }
      return collection;
    } catch (err) {
      this.logger.error(`findOne failed: ${err instanceof Error ? err.message : err}`, err instanceof Error ? err.stack : undefined);
      throw err;
    }
  }

  /**
   * Updates a collection.
   * @param id - The id of the collection to update.
   * @param userId - The id of the user updating the collection.
   * @param dto - The data to update the collection with.
   * @returns The updated collection.
   */
  async update(id: string, userId: string, dto: UpdateCollectionDto): Promise<Collection> {
    try {
      await assertCollectionOwner(this.collectionRepository, id, userId);
      const result = await this.collectionRepository.update(id, dto);
      if (result.affected === 0) {
        throw new NotFoundException(`Collection ${id} not found`);
      }
      this.eventEmitter.emit(COLLECTION_ENDED_EVENT, { collectionId: id });
      return this.findOne(id);
    } catch (err) {
      this.logger.error(`update failed: ${err instanceof Error ? err.message : err}`, err instanceof Error ? err.stack : undefined);
      throw err;
    }
  }

  /**
   * Removes a collection.
   * @param id - The id of the collection to remove.
   * @param userId - The id of the user removing the collection.
   * @returns void
   */
  async remove(id: string, userId: string): Promise<void> {
    try {
      await assertCollectionOwner(this.collectionRepository, id, userId);
      this.eventEmitter.emit(COLLECTION_REMOVED_EVENT, { collectionId: id });
      const result = await this.collectionRepository.softDelete(id);
      if (result.affected === 0) {
        throw new NotFoundException(`Collection ${id} not found`);
      }
    } catch (err) {
      this.logger.error(`remove failed: ${err instanceof Error ? err.message : err}`, err instanceof Error ? err.stack : undefined);
      throw err;
    }
  }

  /**
   * Ends expired ACTIVE collections (scheduler path).
   * Get expired collections, then patch each status (same update + event as PATCH).
   * @returns Number of collections ended
   */
  async endExpiredCollections(): Promise<number> {
    const now = new Date();
    const expiredCollections = await this.collectionRepository.find({
      where: { status: CollectionStatus.ACTIVE, endsAt: LessThanOrEqual(now) },
      select: ['id'],
    });
    if (expiredCollections.length === 0) return 0;
    for (const { id } of expiredCollections) {
      await this.collectionRepository.update(id, {
        status: CollectionStatus.ENDED,
      });
      this.eventEmitter.emit(COLLECTION_ENDED_EVENT, { collectionId: id });
    }
    return expiredCollections.length;
  }

}
