import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { CreateBidDto } from './create-bid.dto';

describe('CreateBidDto', () => {
  it('should pass with valid data', async () => {
    const dto = plainToInstance(CreateBidDto, {
      collectionId: '123e4567-e89b-12d3-a456-426614174000',
      price: 100.5,
    });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('should fail when collectionId is not a valid UUID', async () => {
    const dto = plainToInstance(CreateBidDto, {
      collectionId: 'not-uuid',
      price: 100,
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.property === 'collectionId')).toBe(true);
  });

  it('should fail when price is negative', async () => {
    const dto = plainToInstance(CreateBidDto, {
      collectionId: '123e4567-e89b-12d3-a456-426614174000',
      price: -10,
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.property === 'price')).toBe(true);
  });

  it('should fail when price is missing', async () => {
    const dto = plainToInstance(CreateBidDto, {
      collectionId: '123e4567-e89b-12d3-a456-426614174000',
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });
});
