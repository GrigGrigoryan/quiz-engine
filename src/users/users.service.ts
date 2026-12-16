import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { UserRole } from '../common/enums/user-role.enum';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
  ) {}

  async create(dto: CreateUserDto): Promise<UserResponseDto> {
    if (await this.findByEmail(dto.email)) {
      throw new ConflictException('User with this email already exists');
    }
    const password = await bcrypt.hash(dto.password, 10);
    return toUserResponse(await this.users.save(this.users.create({ ...dto, password })));
  }

  async findAll(): Promise<UserResponseDto[]> {
    return (await this.users.find()).map(toUserResponse);
  }

  async getProfile(userId: string): Promise<UserResponseDto> {
    return toUserResponse(await this.findById(userId));
  }

  findByEmail(email: string): Promise<User | null> {
    return this.users.findOne({ where: { email } });
  }

  /** The super-admin role can be neither granted nor taken away through the API. */
  async updateRole(userId: string, { role }: UpdateUserRoleDto): Promise<UserResponseDto> {
    const user = await this.findById(userId);
    if (user.role === UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Cannot modify super admin role');
    }
    if (role === UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Cannot set user to super admin role');
    }
    user.role = role;
    return toUserResponse(await this.users.save(user));
  }

  private async findById(id: string): Promise<User> {
    const user = await this.users.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }
}

export function toUserResponse(user: User): UserResponseDto {
  const { password: _password, ...rest } = user;
  return rest;
}
