import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { User, UserRole } from './entities/user.entity';

interface CreateUserInput {
  email: string;
  passwordHash: string;
  role?: UserRole;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
  ) {}

  findAll(): Promise<User[]> {
    return this.usersRepo.find();
  }

  findByEmail(email: string): Promise<User | null> {
    return this.usersRepo.findOne({ where: { email } });
  }

  findById(id: string): Promise<User | null> {
    return this.usersRepo.findOne({ where: { id } });
  }

  create(input: CreateUserInput): Promise<User> {
    const user = this.usersRepo.create(input);
    return this.usersRepo.save(user);
  }

  async update(
    id: string,
    changes: {
      email?: string;
      currentPassword?: string;
      newPassword?: string;
    },
  ): Promise<User> {
    const user = await this.usersRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');

    if (changes.newPassword) {
      if (!changes.currentPassword) {
        throw new BadRequestException('Current password is required');
      }
      const valid = await bcrypt.compare(
        changes.currentPassword,
        user.passwordHash,
      );
      if (!valid) {
        throw new BadRequestException('Current password is incorrect');
      }
      user.passwordHash = await bcrypt.hash(changes.newPassword, 10);
    }

    if (changes.email) {
      user.email = changes.email;
    }

    return this.usersRepo.save(user);
  }
}
