import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsNumber, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateBidDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  collectionId: string;

  @ApiProperty({ example: 150.5 })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  price: number;
}
