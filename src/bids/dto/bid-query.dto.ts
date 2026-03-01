import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';

export class BidQueryDto {
  @ApiPropertyOptional({ description: 'Filter by collection ID', name: 'collection_id' })
  @IsOptional()
  @IsUUID()
  collectionId?: string;
}
