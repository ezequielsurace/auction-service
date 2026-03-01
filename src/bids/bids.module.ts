import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Bid } from './entities/bid.entity';
import { Collection } from '../collections/entities/collection.entity';
import { BidsService } from './bids.service';
import { BidsController } from './bids.controller';
import { LoggingListener } from './listeners/logging.listener';
import { MetricsListener } from './listeners/metrics.listener';

@Module({
  imports: [
    TypeOrmModule.forFeature([Bid, Collection]),
  ],
  providers: [BidsService, LoggingListener, MetricsListener],
  controllers: [BidsController],
  exports: [BidsService],
})
export class BidsModule {}
