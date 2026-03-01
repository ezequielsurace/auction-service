import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CollectionStatus } from '../entities/collection-status.enum';
import { BidResponseDto } from '../../bids/dto/bid-response.dto';
import { UserResponseDto } from '../../users/dto/user-response.dto';

export class CollectionResponseDto {
  @ApiProperty()
  id: string;

  @ApiPropertyOptional({ description: 'Owner user ID (who can update/delete/accept/reject bids)' })
  userId?: string | null;

  @ApiPropertyOptional({ type: () => UserResponseDto, description: 'Owner of the collection' })
  user?: UserResponseDto;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional({ nullable: true })
  description: string | null;

  @ApiPropertyOptional({ nullable: true, description: 'URL of the collection image' })
  imageUrl: string | null;

  @ApiProperty()
  quantity: number;

  @ApiProperty()
  startingPrice: string;

  @ApiPropertyOptional({ nullable: true })
  currentHighestBid: string | null;

  @ApiProperty({ enum: CollectionStatus })
  status: CollectionStatus;

  @ApiProperty()
  endsAt: Date;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiPropertyOptional({ type: [BidResponseDto], description: 'Bids placed on this collection' })
  bids?: BidResponseDto[];
}
