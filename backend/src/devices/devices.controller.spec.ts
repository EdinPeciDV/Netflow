import { Test, TestingModule } from '@nestjs/testing';
import { User, UserRole } from '../users/entities/user.entity';
import { Device } from './entities/device.entity';
import { DevicesController } from './devices.controller';
import { DevicesService } from './devices.service';

const viewer: User = {
  id: 'u-1',
  email: 'user@test.com',
  passwordHash: '',
  role: UserRole.VIEWER,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const device: Device = {
  id: 'd-1',
  name: 'Router',
  ipAddress: '10.0.0.1',
  tokenHash: null,
  lastSeenAt: null,
  owner: viewer,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('DevicesController', () => {
  let controller: DevicesController;
  let service: jest.Mocked<DevicesService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DevicesController],
      providers: [
        {
          provide: DevicesService,
          useValue: {
            create: jest.fn().mockResolvedValue(device),
            findAllForUser: jest.fn().mockResolvedValue([device]),
            findOne: jest.fn().mockResolvedValue(device),
            remove: jest.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compile();

    controller = module.get(DevicesController);
    service = module.get(DevicesService);
  });

  it('create() should delegate to service', async () => {
    const dto = { name: 'Router', ipAddress: '10.0.0.1' };
    const result = await controller.create(dto, { user: viewer });
    expect(service.create).toHaveBeenCalledWith(dto, viewer);
    expect(result.id).toBe('d-1');
  });

  it('findAll() should return devices for the user', async () => {
    const result = await controller.findAll({ user: viewer });
    expect(service.findAllForUser).toHaveBeenCalledWith(viewer);
    expect(result).toHaveLength(1);
  });

  it('findOne() should return a single device', async () => {
    const result = await controller.findOne('d-1', { user: viewer });
    expect(service.findOne).toHaveBeenCalledWith('d-1', viewer);
    expect(result.name).toBe('Router');
  });

  it('remove() should delegate to service', async () => {
    await controller.remove('d-1', { user: viewer });
    expect(service.remove).toHaveBeenCalledWith('d-1', viewer);
  });
});
