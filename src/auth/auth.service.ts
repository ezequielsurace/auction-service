import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';
import type { CreateUserDto } from '../users/dto/create-user.dto';
import type { AuthResult, JwtPayload } from './types/auth.types';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) { }

  /**
   * Validates a user's credentials.
   * @param email - The email of the user.
   * @param password - The password of the user.
   * @returns The validated user.
   */
  async validateUser(email: string, password: string): Promise<User | null> {
    const [user] = await this.usersService.findAll({ email });
    if (!user) return null;
    const valid = await this.usersService.validatePassword(user, password);
    return valid ? user : null;
  }

  /**
   * Logs in a user.
   * @param email - The email of the user.
   * @param password - The password of the user.
   * @returns The logged in user.
   */
  async login(email: string, password: string): Promise<AuthResult> {
    const user = await this.validateUser(email, password);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return this.signUser(user);
  }

  /**
   * Registers a new user.
   * @param dto - The user data (name, email, password, optional avatarUrl).
   * @returns The registered user.
   */
  async register(dto: CreateUserDto): Promise<AuthResult> {
    const user = await this.usersService.create(dto);
    return this.signUser(user);
  }

  /**
   * Gets a user's profile.
   * @param user - The user to get the profile of.
   * @returns The user's profile.
   */
  async getProfile(user: User): Promise<AuthResult['user']> {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl ?? null,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  /**
   * Updates a user's profile.
   * @param user - The user to update the profile of.
   * @param data - The data to update the profile with.
   * @returns The updated user's profile.
   */
  async update(
    user: User,
    data: { name?: string; email?: string; password?: string; avatarUrl?: string | null },
  ): Promise<AuthResult['user']> {
    const updated = await this.usersService.update(user.id, data);
    return this.getProfile(updated);
  }

  /**
   * Signs a user.
   * @param user - The user to sign.
   * @returns The signed user.
   */
  private signUser(user: User): AuthResult {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
    };
    const access_token = this.jwtService.sign(payload);
    return {
      access_token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl ?? null,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    };
  }
}