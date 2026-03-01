import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Collection } from '../../collections/entities/collection.entity';
import { User } from '../../users/entities/user.entity';
import { BidStatus } from './bid-status.enum';

@Entity('bid')
@Index('IDX_bid_collection_accepted', ['collectionId'], {
  unique: true,
  where: 'status = \'accepted\'',
})
export class Bid extends BaseEntity {
  @Column({ name: 'collection_id', type: 'uuid' })
  collectionId: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({
    type: 'decimal',
    precision: 18,
    scale: 2,
  })
  price: string;

  @Column({
    type: 'enum',
    enum: BidStatus,
    default: BidStatus.PENDING,
  })
  status: BidStatus;

  @ManyToOne(() => Collection, (collection) => collection.bids, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'collection_id' })
  collection: Collection;

  @ManyToOne(() => User, (user) => user.bids, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
