import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { DataSource } from 'typeorm';

interface ComponentHealth {
  status: 'up' | 'down';
  responseTimeMs?: number;
  error?: string;
}

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
  ) {}

  async check(): Promise<{
    status: 'healthy' | 'degraded';
    timestamp: string;
    uptime: number;
    version: string;
    environment: string;
    memory: { rss: number; heapUsed: number; heapTotal: number };
    components: { database: ComponentHealth; redis: ComponentHealth };
  }> {
    const [database, redis] = await Promise.all([
      this.checkDatabase(),
      this.checkRedis(),
    ]);

    const allUp = database.status === 'up' && redis.status === 'up';
    const mem = process.memoryUsage();

    return {
      status: allUp ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      version: process.env.npm_package_version ?? '1.0.0',
      environment: process.env.NODE_ENV ?? 'development',
      memory: {
        rss: Math.round(mem.rss / 1024 / 1024),
        heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
        heapTotal: Math.round(mem.heapTotal / 1024 / 1024),
      },
      components: { database, redis },
    };
  }

  private async checkDatabase(): Promise<ComponentHealth> {
    const start = Date.now();
    try {
      await this.dataSource.query('SELECT 1');
      return { status: 'up', responseTimeMs: Date.now() - start };
    } catch (err) {
      this.logger.error('Database health check failed', (err as Error).stack);
      return { status: 'down', responseTimeMs: Date.now() - start, error: (err as Error).message };
    }
  }

  private async checkRedis(): Promise<ComponentHealth> {
    const start = Date.now();
    try {
      await this.cache.set('health:ping', 'pong', 5000);
      const val = await this.cache.get('health:ping');
      if (val !== 'pong') throw new Error('Redis read-back mismatch');
      return { status: 'up', responseTimeMs: Date.now() - start };
    } catch (err) {
      this.logger.error('Redis health check failed', (err as Error).stack);
      return { status: 'down', responseTimeMs: Date.now() - start, error: (err as Error).message };
    }
  }
}
