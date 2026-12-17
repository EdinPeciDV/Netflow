jest.mock('@nestjs/jwt', () => {
  class JwtService {
    sign() {
      return 'mock-jwt-token';
    }
    verify() {
      return {};
    }
  }
  return { JwtService };
});

import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { JwtService } from '@nestjs/jwt';
import { AuthController } from '../src/auth/auth.controller';
import { AuthService } from '../src/auth/auth.service';
import { UsersService } from '../src/users/users.service';

const users: Array<{ id: string; email: string; passwordHash: string; role: string }> = [];

const mockUsersService = {
  findByEmail: jest.fn((email: string) =>
    Promise.resolve(users.find((u) => u.email === email) || null),
  ),
  create: jest.fn((input: { email: string; passwordHash: string }) => {
    const user = {
      id: `user-${users.length + 1}`,
      email: input.email,
      passwordHash: input.passwordHash,
      role: 'viewer',
    };
    users.push(user);
    return Promise.resolve(user);
  }),
};

describe('AuthController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    users.length = 0;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: JwtService, useValue: new JwtService() },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /auth/register', () => {
    it('registers a new user and returns a JWT', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: 'test@example.com', password: 'password123' })
        .expect(201)
        .expect((res) => {
          expect(res.body.accessToken).toBe('mock-jwt-token');
        });
    });

    it('rejects duplicate email with 409', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: 'test@example.com', password: 'password123' })
        .expect(409);
    });

    it('rejects invalid email with 400', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: 'not-an-email', password: 'password123' })
        .expect(400);
    });

    it('rejects short password with 400', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: 'short@example.com', password: 'short' })
        .expect(400);
    });
  });

  describe('POST /auth/login', () => {
    it('logs in with valid credentials and returns a JWT', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'test@example.com', password: 'password123' })
        .expect(201)
        .expect((res) => {
          expect(res.body.accessToken).toBe('mock-jwt-token');
        });
    });

    it('rejects unknown email with 401', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'unknown@example.com', password: 'password123' })
        .expect(401);
    });

    it('rejects wrong password with 401', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'test@example.com', password: 'wrongpassword' })
        .expect(401);
    });
  });
});
