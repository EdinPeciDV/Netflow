jest.mock('@nestjs/passport', () => ({
  AuthGuard: () =>
    class {
      canActivate() {
        return true;
      }
    },
}));

import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { UserRole } from './entities/user.entity';

const mockUser = {
  id: 'u1',
  email: 'test@test.com',
  passwordHash: 'hash',
  role: UserRole.VIEWER,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('UsersController', () => {
  let controller: UsersController;
  let service: { findAll: jest.Mock; findById: jest.Mock; update: jest.Mock };

  beforeEach(() => {
    service = {
      findAll: jest.fn().mockResolvedValue([mockUser]),
      findById: jest.fn().mockResolvedValue(mockUser),
      update: jest.fn().mockResolvedValue({ ...mockUser, email: 'new@test.com' }),
    };
    controller = new UsersController(service as unknown as UsersService);
  });

  it('listUsers should delegate to findAll', async () => {
    const result = await controller.listUsers();
    expect(service.findAll).toHaveBeenCalled();
    expect(result).toHaveLength(1);
  });

  it('getProfile should return the authenticated user', async () => {
    const result = await controller.getProfile({ user: { id: 'u1' } });
    expect(service.findById).toHaveBeenCalledWith('u1');
    expect(result).toEqual(mockUser);
  });

  it('updateProfile should pass dto to update', async () => {
    const dto = { email: 'new@test.com' };
    const result = await controller.updateProfile({ user: { id: 'u1' } }, dto);
    expect(service.update).toHaveBeenCalledWith('u1', dto);
    expect(result.email).toBe('new@test.com');
  });
});
