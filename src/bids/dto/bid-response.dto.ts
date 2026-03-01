import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BidStatus } from '../entities/bid-status.enum';
import { UserResponseDto } from '../../users/dto/user-response.dto';
import { CollectionResponseDto } from '../../collections/dto/collection-response.dto';

export class BidResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  collectionId: string;

  @ApiProperty()
  userId: string;

  @ApiProperty()
  price: string;

  @ApiProperty({ enum: BidStatus })
  status: BidStatus;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiPropertyOptional({ type: () => UserResponseDto })
  user?: UserResponseDto;

  @ApiPropertyOptional({ type: () => CollectionResponseDto })
  collection?: CollectionResponseDto;
}
