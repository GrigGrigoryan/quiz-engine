import {
  Injectable,
  ConflictException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';
import { UserContextService } from '../common/context/user-context.service';
import { UserRole } from '../common/enums/user-role.enum';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly userContextService: UserContextService,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<UserResponseDto> {
    const existingUser = await this.findByEmail(createUserDto.email);

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    const hashedPassword = await bcrypt.hash(createUserDto.password, 10);

    const user = this.userRepository.create({
      ...createUserDto,
      password: hashedPassword,
    });

    const savedUser = await this.userRepository.save(user);
    return this.toResponseDto(savedUser);
  }

  async findAll(): Promise<UserResponseDto[]> {
    const users = await this.userRepository.find();
    return users.map(user => this.toResponseDto(user));
  }

  async findOne(id: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { email } });
  }

  async getProfile(): Promise<UserResponseDto> {
    const userId = this.userContextService.getUserId();
    const user = await this.findOne(userId);
    return this.toResponseDto(user);
  }

  async updateUserRole(userId: string, updateUserRoleDto: UpdateUserRoleDto): Promise<UserResponseDto> {
    const currentUserRole = this.userContextService.getUserRole();

    // Only super admins can update user roles
    if (currentUserRole !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Only super admins can update user roles');
    }

    const user = await this.findOne(userId);

    // Prevent changing super admin role
    if (user.role === UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Cannot modify super admin role');
    }

    // Prevent setting someone to super admin
    if (updateUserRoleDto.role === UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Cannot set user to super admin role');
    }

    user.role = updateUserRoleDto.role;
    const updatedUser = await this.userRepository.save(user);
    return this.toResponseDto(updatedUser);
  }

  private toResponseDto(user: User): UserResponseDto {
    const { password, ...result } = user;
    return result;
  }
}
