import { BadRequestException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, TestingModule } from '@nestjs/testing';
import { Repository } from 'typeorm';
import { User, UserRole } from './entities/user.entity';
import { UsersService } from './users.service';

jest.mock('bcrypt', () => ({
  compare: jest.fn(),
  hash: jest.fn().mockResolvedValue('new-hashed-pw'),
}));

import * as bcrypt from 'bcrypt';

const mockRepo = () => ({
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
});

const sampleUser: User = {
  id: 'u1',
  email: 'user@test.com',
  passwordHash: 'old-hash',
  role: UserRole.VIEWER,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('UsersService', () => {
  let service: UsersService;
  let repo: jest.Mocked<Repository<User>>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(User), useFactory: mockRepo },
      ],
    }).compile();

    service = module.get(UsersService);
    repo = module.get(getRepositoryToken(User));
  });

  describe('findAll', () => {
    it('should return all users', async () => {
      repo.find.mockResolvedValue([sampleUser]);
      const result = await service.findAll();
      expect(result).toHaveLength(1);
      expect(repo.find).toHaveBeenCalled();
    });
  });

  describe('findByEmail', () => {
    it('should query by email', async () => {
      repo.findOne.mockResolvedValue(sampleUser);
      const result = await service.findByEmail('user@test.com');
      expect(repo.findOne).toHaveBeenCalledWith({ where: { email: 'user@test.com' } });
      expect(result).toEqual(sampleUser);
    });

    it('should return null when not found', async () => {
      repo.findOne.mockResolvedValue(null);
      const result = await service.findByEmail('missing@test.com');
      expect(result).toBeNull();
    });
  });

  describe('findById', () => {
    it('should query by id', async () => {
      repo.findOne.mockResolvedValue(sampleUser);
      const result = await service.findById('u1');
      expect(repo.findOne).toHaveBeenCalledWith({ where: { id: 'u1' } });
      expect(result).toEqual(sampleUser);
    });
  });

  describe('create', () => {
    it('should create and save a user', async () => {
      const input = { email: 'new@test.com', passwordHash: 'hashed' };
      const created = { ...sampleUser, ...input };
      repo.create.mockReturnValue(created);
      repo.save.mockResolvedValue(created);

      const result = await service.create(input);

      expect(repo.create).toHaveBeenCalledWith(input);
      expect(repo.save).toHaveBeenCalledWith(created);
      expect(result.email).toBe('new@test.com');
    });
  });

  describe('update', () => {
    it('should update email only', async () => {
      repo.findOne.mockResolvedValue({ ...sampleUser });
      repo.save.mockImplementation(async (u) => u as User);

      const result = await service.update('u1', { email: 'new@test.com' });

      expect(result.email).toBe('new@test.com');
    });

    it('should throw NotFoundException when user is missing', async () => {
      repo.findOne.mockResolvedValue(null);
      await expect(service.update('missing', { email: 'x@y.z' })).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should change password when current password is correct', async () => {
      repo.findOne.mockResolvedValue({ ...sampleUser });
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      repo.save.mockImplementation(async (u) => u as User);

      const result = await service.update('u1', {
        currentPassword: 'old-pass',
        newPassword: 'new-pass',
      });

      expect(bcrypt.compare).toHaveBeenCalledWith('old-pass', 'old-hash');
      expect(bcrypt.hash).toHaveBeenCalledWith('new-pass', 10);
      expect(result.passwordHash).toBe('new-hashed-pw');
    });

    it('should throw BadRequestException when currentPassword is missing', async () => {
      repo.findOne.mockResolvedValue({ ...sampleUser });

      await expect(
        service.update('u1', { newPassword: 'new-pass' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when current password is wrong', async () => {
      repo.findOne.mockResolvedValue({ ...sampleUser });
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.update('u1', { currentPassword: 'wrong', newPassword: 'new-pass' }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
