jest.mock('@nestjs/websockets', () => {
  const noop = () => () => undefined;
  return {
    WebSocketGateway: noop,
    WebSocketServer: noop,
    SubscribeMessage: noop,
    MessageBody: noop,
    ConnectedSocket: noop,
  };
});
jest.mock('@nestjs/jwt', () => ({ JwtService: class JwtService {} }));

import { NotFoundException } from '@nestjs/common';
import { FlowsService } from './flows.service';
import { FlowRecord } from './entities/flow-record.entity';
import { Device } from '../devices/entities/device.entity';
import { UserRole } from '../users/entities/user.entity';

const mockDevice: Device = {
  id: 'dev-1',
  name: 'Router-A',
  ipAddress: '10.0.0.1',
  tokenHash: null,
  lastSeenAt: null,
  owner: { id: 'u-1', email: 'a@test.com', passwordHash: '', role: UserRole.ADMIN, createdAt: new Date(), updatedAt: new Date() },
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockRecord: FlowRecord = {
  id: 'fr-1',
  device: mockDevice,
  srcIp: '192.168.1.1',
  dstIp: '10.0.0.2',
  srcPort: 443,
  dstPort: 8080,
  protocol: 6,
  bytes: 1500,
  packets: 10,
  startTime: new Date('2026-12-21T00:00:00Z'),
  endTime: new Date('2026-12-21T00:01:00Z'),
  createdAt: new Date(),
};

const makeQb = (result: unknown) => {
  const qb: Record<string, jest.Mock> = {};
  const self = () => qb;
  for (const m of [
    'select', 'addSelect', 'leftJoinAndSelect', 'leftJoin',
    'where', 'andWhere', 'orderBy', 'take', 'skip',
    'groupBy', 'limit',
  ]) {
    qb[m] = jest.fn().mockImplementation(self);
  }
  qb.getManyAndCount = jest.fn().mockResolvedValue(result);
  qb.getRawOne = jest.fn().mockResolvedValue(result);
  qb.getRawMany = jest.fn().mockResolvedValue(result);
  return qb;
};

describe('FlowsService', () => {
  let service: FlowsService;
  let flowsRepo: Record<string, jest.Mock>;
  let devicesRepo: Record<string, jest.Mock>;
  let gateway: Record<string, jest.Mock>;
  let alertEventsService: Record<string, jest.Mock>;
  let alertsGateway: Record<string, jest.Mock>;

  beforeEach(() => {
    flowsRepo = {
      createQueryBuilder: jest.fn(),
      create: jest.fn((data) => ({ id: 'fr-new', ...data })),
      save: jest.fn((records) => Promise.resolve(records)),
    };
    devicesRepo = { findOne: jest.fn() };
    gateway = { broadcastFlows: jest.fn() };
    alertEventsService = { evaluate: jest.fn().mockResolvedValue([]) };
    alertsGateway = { broadcastAlert: jest.fn() };

    service = new FlowsService(
      flowsRepo as any,
      devicesRepo as any,
      gateway as any,
      alertEventsService as any,
      alertsGateway as any,
    );
  });

  describe('findMany', () => {
    it('returns paginated flow records', async () => {
      const qb = makeQb([[mockRecord], 1]);
      flowsRepo.createQueryBuilder.mockReturnValue(qb);

      const result = await service.findMany({ limit: 10, offset: 0 });

      expect(result).toEqual({ data: [mockRecord], total: 1 });
      expect(qb.take).toHaveBeenCalledWith(10);
      expect(qb.skip).toHaveBeenCalledWith(0);
    });

    it('applies optional filters', async () => {
      const qb = makeQb([[], 0]);
      flowsRepo.createQueryBuilder.mockReturnValue(qb);

      await service.findMany({ deviceId: 'dev-1', protocol: 6, startFrom: '2026-01-01', endBefore: '2026-12-31' });

      expect(qb.andWhere).toHaveBeenCalledTimes(4);
    });

    it('uses default limit and offset when omitted', async () => {
      const qb = makeQb([[], 0]);
      flowsRepo.createQueryBuilder.mockReturnValue(qb);

      await service.findMany({});

      expect(qb.take).toHaveBeenCalledWith(100);
      expect(qb.skip).toHaveBeenCalledWith(0);
    });
  });

  describe('stats', () => {
    it('returns aggregated stats without deviceId', async () => {
      const qb = makeQb({ flowCount: '42', totalBytes: '100000', totalPackets: '500' });
      flowsRepo.createQueryBuilder.mockReturnValue(qb);

      const result = await service.stats();

      expect(result).toEqual({ deviceId: null, flowCount: 42, totalBytes: '100000', totalPackets: 500 });
      expect(qb.leftJoin).not.toHaveBeenCalled();
    });

    it('filters by deviceId when provided', async () => {
      const qb = makeQb({ flowCount: '1', totalBytes: '500', totalPackets: '3' });
      flowsRepo.createQueryBuilder.mockReturnValue(qb);

      const result = await service.stats('dev-1');

      expect(result.deviceId).toBe('dev-1');
      expect(qb.leftJoin).toHaveBeenCalled();
      expect(qb.where).toHaveBeenCalledWith('device.id = :deviceId', { deviceId: 'dev-1' });
    });

    it('handles null raw result', async () => {
      const qb = makeQb(undefined);
      flowsRepo.createQueryBuilder.mockReturnValue(qb);

      const result = await service.stats();

      expect(result).toEqual({ deviceId: null, flowCount: 0, totalBytes: '0', totalPackets: 0 });
    });
  });

  describe('aggregate', () => {
    it('returns time-bucketed aggregations', async () => {
      const qb = makeQb([{ bucket: new Date('2026-12-21'), flowCount: '5', totalBytes: '2000', totalPackets: '20' }]);
      flowsRepo.createQueryBuilder.mockReturnValue(qb);

      const result = await service.aggregate({});

      expect(result).toHaveLength(1);
      expect(result[0].flowCount).toBe(5);
      expect(result[0].totalPackets).toBe(20);
    });

    it('applies device and time filters', async () => {
      const qb = makeQb([]);
      flowsRepo.createQueryBuilder.mockReturnValue(qb);

      await service.aggregate({ deviceId: 'dev-1', startFrom: '2026-01-01', endBefore: '2026-12-31' });

      expect(qb.leftJoin).toHaveBeenCalled();
      expect(qb.andWhere).toHaveBeenCalledTimes(2);
    });
  });

  describe('ingest', () => {
    const ingestDto = {
      deviceId: 'dev-1',
      records: [
        { srcIp: '192.168.1.1', dstIp: '10.0.0.2', srcPort: 443, dstPort: 80, protocol: 6, bytes: 1500, packets: 10, startTime: '2026-12-21T00:00:00Z', endTime: '2026-12-21T00:01:00Z' },
      ],
    };

    it('saves records and broadcasts via gateway', async () => {
      devicesRepo.findOne.mockResolvedValue(mockDevice);

      const result = await service.ingest(ingestDto);

      expect(result).toEqual({ received: 1 });
      expect(flowsRepo.create).toHaveBeenCalledTimes(1);
      expect(flowsRepo.save).toHaveBeenCalled();
      expect(gateway.broadcastFlows).toHaveBeenCalledWith('dev-1', expect.any(Array));
    });

    it('throws NotFoundException for unknown device', async () => {
      devicesRepo.findOne.mockResolvedValue(null);

      await expect(service.ingest(ingestDto)).rejects.toThrow(NotFoundException);
      expect(flowsRepo.save).not.toHaveBeenCalled();
    });

    it('evaluates alert rules and broadcasts fired alerts', async () => {
      devicesRepo.findOne.mockResolvedValue(mockDevice);
      const firedEvent = { id: 'evt-1', severity: 'critical' };
      alertEventsService.evaluate.mockResolvedValueOnce([firedEvent]).mockResolvedValue([]);

      await service.ingest(ingestDto);

      expect(alertEventsService.evaluate).toHaveBeenCalledTimes(3);
      expect(alertsGateway.broadcastAlert).toHaveBeenCalledWith(firedEvent);
    });
  });

  describe('topTalkers', () => {
    it('merges src and dst rows sorted by totalBytes', async () => {
      const srcRows = [{ ip: '1.1.1.1', direction: 'src', totalBytes: '5000', flowCount: '3' }];
      const dstRows = [{ ip: '2.2.2.2', direction: 'dst', totalBytes: '8000', flowCount: '5' }];
      const qb1 = makeQb(srcRows);
      const qb2 = makeQb(dstRows);
      flowsRepo.createQueryBuilder.mockReturnValueOnce(qb1).mockReturnValueOnce(qb2);

      const result = await service.topTalkers(10);

      expect(result[0].ip).toBe('2.2.2.2');
      expect(result[0].totalBytes).toBe('8000');
      expect(result[1].ip).toBe('1.1.1.1');
      expect(result).toHaveLength(2);
    });

    it('defaults to limit 10', async () => {
      const qb = makeQb([]);
      flowsRepo.createQueryBuilder.mockReturnValue(qb);

      await service.topTalkers();

      expect(qb.limit).toHaveBeenCalledWith(10);
    });
  });
});
