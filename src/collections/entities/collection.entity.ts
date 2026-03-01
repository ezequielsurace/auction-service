import { Entity, Column, OneToMany, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Bid } from '../../bids/entities/bid.entity';
import { User } from '../../users/entities/user.entity';
import { CollectionStatus } from './collection-status.enum';

/** Composite index for scheduler query: WHERE status = 'active' AND ends_at <= now() */
@Index('IDX_collection_status_ends_at', ['status', 'endsAt'])
@Entity('collection')
export class Collection extends BaseEntity {
  @Column({ name: 'user_id', type: 'uuid', nullable: true })
  userId: string | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'image_url', type: 'varchar', length: 2048, nullable: true })
  imageUrl: string | null;

  @Column({ type: 'int', default: 0 })
  quantity: number;

  @Column({
    name: 'starting_price',
    type: 'decimal',
    precision: 18,
    scale: 2,
  })
  startingPrice: string;

  @Column({
    name: 'current_highest_bid',
    type: 'decimal',
    precision: 18,
    scale: 2,
    nullable: true,
  })
  currentHighestBid: string | null;

  @Column({
    type: 'enum',
    enum: CollectionStatus,
    default: CollectionStatus.ACTIVE,
  })
  status: CollectionStatus;

  @Column({ name: 'ends_at', type: 'timestamp' })
  endsAt: Date;

  @OneToMany(() => Bid, (bid) => bid.collection)
  bids: Bid[];
}
