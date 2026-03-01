import { Injectable, Logger, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import type { CreateUserDto } from './dto/create-user.dto';
import type { UpdateUserDto } from './dto/update-user.dto';
import type { UserQueryDto } from './dto/user-query.dto';
import { USER_QUERY_FILTERS } from './filters/user-query.filters';
import { applyQueryFilters } from '../common/database/query-filter.helper';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) { }

  /**
   * Creates a new user.
   * @param dto - The user data (name, email, password, optional avatarUrl).
   * @returns The created user.
   */
  async create(dto: CreateUserDto): Promise<User> {
    try {
      const existing = await this.userRepository.findOne({ where: { email: dto.email } });
      if (existing) {
        throw new ConflictException('Email already registered');
      }
      const passwordHash = await bcrypt.hash(dto.password, 10);
      const user = this.userRepository.create({
        name: dto.name,
        email: dto.email,
        passwordHash,
        avatarUrl: dto.avatarUrl ?? null,
      });
      return this.userRepository.save(user);
    } catch (err) {
      this.logger.error(`create failed: ${err instanceof Error ? err.message : err}`, err instanceof Error ? err.stack : undefined);
      throw err;
    }
  }

  /**
   * Finds users with optional query filters.
   * @param query - Optional filters (e.g. email).
   * @returns The list of users.
   */
  async findAll(query: UserQueryDto): Promise<User[]> {
    try {
      const qb = this.userRepository
        .createQueryBuilder('user')
        .orderBy('user.createdAt', 'DESC');

      applyQueryFilters<UserQueryDto>(qb, query, USER_QUERY_FILTERS);
      return qb.getMany();
    } catch (err) {
      this.logger.error(`findAll failed: ${err instanceof Error ? err.message : err}`, err instanceof Error ? err.stack : undefined);
      throw err;
    }
  }

  /**
   * Finds a user by id.
   * @param id - The id of the user to find.
   * @returns The user.
   */
  async findOne(id: string): Promise<User | null> {
    try {
      return this.userRepository.findOne({ where: { id } });
    } catch (err) {
      this.logger.error(`findById failed: ${err instanceof Error ? err.message : err}`, err instanceof Error ? err.stack : undefined);
      throw err;
    }
  }

  /**
   * Updates a user.
   * @param id - The id of the user to update.
   * @param data - The data to update the user with.
   * @returns The updated user.
   */
  async update(id: string, data: UpdateUserDto): Promise<User> {
    try {
      const user = await this.userRepository.findOne({ where: { id } });
      if (!user) throw new NotFoundException('User not found');
      if (data.email !== undefined) {
        const existing = await this.userRepository.findOne({
          where: { email: data.email },
        });
        if (existing && existing.id !== id) {
          throw new ConflictException('Email already in use');
        }
      }
      const partial: Partial<User> = {};
      if (data.name !== undefined) partial.name = data.name;
      if (data.email !== undefined) partial.email = data.email;
      if (data.avatarUrl !== undefined) partial.avatarUrl = data.avatarUrl ?? null;
      if (data.password !== undefined) {
        partial.passwordHash = await bcrypt.hash(data.password, 10);
      }
      const result = await this.userRepository.update(id, partial);
      if (result.affected === 0) {
        throw new NotFoundException('User not found');
      }
      const updated = await this.userRepository.findOne({ where: { id } });
      if (!updated) throw new NotFoundException('User not found');
      return updated;
    } catch (err) {
      this.logger.error(`update failed: ${err instanceof Error ? err.message : err}`, err instanceof Error ? err.stack : undefined);
      throw err;
    }
  }

  /**
   * Validates a user's password.
   * @param user - The user to validate the password for.
   * @param password - The password to validate.
   * @returns True if the password is valid, false otherwise.
   */
  async validatePassword(user: User, password: string): Promise<boolean> {
    try {
      return bcrypt.compare(password, user.passwordHash);
    } catch (err) {
      this.logger.error(`validatePassword failed: ${err instanceof Error ? err.message : err}`, err instanceof Error ? err.stack : undefined);
      throw err;
    }
  }
}
