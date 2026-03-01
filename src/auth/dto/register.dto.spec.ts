import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { RegisterDto } from './register.dto';

describe('RegisterDto', () => {
  it('should pass with valid data', async () => {
    const dto = plainToInstance(RegisterDto, {
      name: 'John Doe',
      email: 'john@example.com',
      password: 'Password123!',
    });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('should fail when name is empty', async () => {
    const dto = plainToInstance(RegisterDto, {
      name: '',
      email: 'john@example.com',
      password: 'Password123!',
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.property === 'name')).toBe(true);
  });

  it('should fail when email is invalid', async () => {
    const dto = plainToInstance(RegisterDto, {
      name: 'John',
      email: 'not-an-email',
      password: 'Password123!',
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.property === 'email')).toBe(true);
  });

  it('should fail when password is too short', async () => {
    const dto = plainToInstance(RegisterDto, {
      name: 'John',
      email: 'john@example.com',
      password: 'short',
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.property === 'password')).toBe(true);
  });
});
