import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsInt,
  Min,
  Max,
  IsNumber,
  IsDateString,
  IsUrl,
  MaxLength,
  MinLength,
  IsNotEmpty,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateCollectionDto {
  @ApiProperty({ example: 'Vintage Art Collection', minLength: 1, maxLength: 255 })
  @IsNotEmpty({ message: 'name must not be empty' })
  @IsString()
  @MinLength(1, { message: 'name must be at least 1 character' })
  @MaxLength(255, { message: 'name must be at most 255 characters' })
  name: string;

  @ApiPropertyOptional({ example: 'A rare collection of vintage art pieces' })
  @IsOptional()
  @IsString()
  @MaxLength(2000, { message: 'description must be at most 2000 characters' })
  description?: string;

  @ApiPropertyOptional({ example: 'https://example.com/image.jpg' })
  @IsOptional()
  @IsUrl({}, { message: 'image_url must be a valid URL' })
  @MaxLength(2048, { message: 'image_url must be at most 2048 characters' })
  imageUrl?: string;

  @ApiPropertyOptional({ example: 1, default: 0, minimum: 0, maximum: 999 })
  @IsOptional()
  @IsInt({ message: 'quantity must be an integer' })
  @Min(0, { message: 'quantity must be at least 0' })
  @Max(999, { message: 'quantity must be at most 999' })
  @Type(() => Number)
  quantity?: number;

  @ApiProperty({ example: 100.5, minimum: 0 })
  @IsNotEmpty({ message: 'starting_price is required' })
  @IsNumber({}, { message: 'starting_price must be a number' })
  @Min(0, { message: 'starting_price must be at least 0' })
  @Type(() => Number)
  startingPrice: number;

  @ApiProperty({ example: '2025-12-31T23:59:59.000Z' })
  @IsNotEmpty({ message: 'endsAt is required' })
  @IsDateString({}, { message: 'endsAt must be a valid ISO 8601 date string' })
  endsAt: string;
}
