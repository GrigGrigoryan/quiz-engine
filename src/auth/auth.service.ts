import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UserRole } from '../common/enums/user-role.enum';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { toUserResponse, UsersService } from '../users/users.service';
import { AuthResponseDto } from './dto/auth-response.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const user = await this.usersService.create({ ...dto, role: UserRole.USER });
    return this.toAuthResponse(user);
  }

  async login({ email, password }: LoginDto): Promise<AuthResponseDto> {
    const user = await this.usersService.findByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return this.toAuthResponse(toUserResponse(user));
  }

  private toAuthResponse(user: UserResponseDto): AuthResponseDto {
    const access_token = this.jwtService.sign({ sub: user.id, email: user.email, role: user.role });
    return { access_token, user };
  }
}
