import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole } from '../users/entities/user.entity';
import { Device } from './entities/device.entity';
import { DevicesService } from './devices.service';

const mockRepo = () => ({
  create: jest.fn(),
  save: jest.fn(),
  find: jest.fn(),
  findOne: jest.fn(),
  remove: jest.fn(),
});

const adminUser: User = {
  id: 'u-admin',
  email: 'admin@test.com',
  passwordHash: '',
  role: UserRole.ADMIN,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const viewerUser: User = {
  id: 'u-viewer',
  email: 'viewer@test.com',
  passwordHash: '',
  role: UserRole.VIEWER,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const sampleDevice: Device = {
  id: 'd-1',
  name: 'Router A',
  ipAddress: '10.0.0.1',
  tokenHash: null,
  lastSeenAt: null,
  owner: viewerUser,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('DevicesService', () => {
  let service: DevicesService;
  let repo: jest.Mocked<Repository<Device>>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DevicesService,
        { provide: getRepositoryToken(Device), useFactory: mockRepo },
      ],
    }).compile();

    service = module.get(DevicesService);
    repo = module.get(getRepositoryToken(Device));
  });

  describe('create', () => {
    it('should create and save a device', async () => {
      const dto = { name: 'Switch B', ipAddress: '10.0.0.2' };
      const created = { ...sampleDevice, ...dto, owner: viewerUser };
      repo.create.mockReturnValue(created);
      repo.save.mockResolvedValue(created);

      const result = await service.create(dto, viewerUser);

      expect(repo.create).toHaveBeenCalledWith({ ...dto, owner: viewerUser });
      expect(repo.save).toHaveBeenCalledWith(created);
      expect(result.name).toBe('Switch B');
    });
  });

  describe('findAllForUser', () => {
    it('should return all devices for admin', async () => {
      repo.find.mockResolvedValue([sampleDevice]);
      const result = await service.findAllForUser(adminUser);
      expect(repo.find).toHaveBeenCalledWith({ relations: ['owner'] });
      expect(result).toHaveLength(1);
    });

    it('should filter by owner for viewer', async () => {
      repo.find.mockResolvedValue([sampleDevice]);
      await service.findAllForUser(viewerUser);
      expect(repo.find).toHaveBeenCalledWith({
        where: { owner: { id: viewerUser.id } },
        relations: ['owner'],
      });
    });
  });

  describe('findOne', () => {
    it('should return device when found and owned', async () => {
      repo.findOne.mockResolvedValue(sampleDevice);
      const result = await service.findOne('d-1', viewerUser);
      expect(result.id).toBe('d-1');
    });

    it('should throw NotFoundException when device missing', async () => {
      repo.findOne.mockResolvedValue(null);
      await expect(service.findOne('missing', viewerUser)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException for non-owner viewer', async () => {
      const otherUser = { ...viewerUser, id: 'u-other' };
      repo.findOne.mockResolvedValue(sampleDevice);
      await expect(service.findOne('d-1', otherUser)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should allow admin to access any device', async () => {
      repo.findOne.mockResolvedValue(sampleDevice);
      const result = await service.findOne('d-1', adminUser);
      expect(result.id).toBe('d-1');
    });
  });

  describe('remove', () => {
    it('should remove device when authorized', async () => {
      repo.findOne.mockResolvedValue(sampleDevice);
      repo.remove.mockResolvedValue(sampleDevice);
      await service.remove('d-1', viewerUser);
      expect(repo.remove).toHaveBeenCalledWith(sampleDevice);
    });

    it('should propagate NotFoundException from findOne', async () => {
      repo.findOne.mockResolvedValue(null);
      await expect(service.remove('missing', viewerUser)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
