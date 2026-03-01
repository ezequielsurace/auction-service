import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Collection } from './entities/collection.entity';
import { Bid } from '../bids/entities/bid.entity';
import { CollectionsService } from './collections.service';
import { CollectionsController } from './collections.controller';
import { CollectionsScheduler } from './schedulers/collections.scheduler';
import { CollectionEndedListener } from './listeners/collection-ended.listener';
import { CollectionRemovedListener } from './listeners/collection-removed.listener';
import { BidsModule } from '../bids/bids.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Collection, Bid]),
    BidsModule,
    AuthModule,
  ],
  providers: [
    CollectionsService,
    CollectionsScheduler,
    CollectionEndedListener,
    CollectionRemovedListener,
  ],
  controllers: [CollectionsController],
  exports: [CollectionsService],
})
export class CollectionsModule {}
