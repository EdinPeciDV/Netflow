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

jest.mock('@nestjs/passport', () => ({
  AuthGuard: () =>
    class MockAuthGuard {
      canActivate() { return true; }
    },
}));

import { FlowsController } from './flows.controller';
import { FlowsService } from './flows.service';

describe('FlowsController', () => {
  let controller: FlowsController;
  let service: Record<string, jest.Mock>;

  beforeEach(() => {
    service = {
      ingest: jest.fn().mockResolvedValue({ received: 2 }),
      findMany: jest.fn().mockResolvedValue({ data: [], total: 0 }),
      stats: jest.fn().mockResolvedValue({ deviceId: null, flowCount: 0, totalBytes: '0', totalPackets: 0 }),
      aggregate: jest.fn().mockResolvedValue([]),
      topTalkers: jest.fn().mockResolvedValue([]),
    };
    controller = new FlowsController(service as unknown as FlowsService);
  });

  it('ingest delegates to service', async () => {
    const dto = { deviceId: 'dev-1', records: [] } as any;
    const result = await controller.ingest(dto);

    expect(service.ingest).toHaveBeenCalledWith(dto);
    expect(result).toEqual({ received: 2 });
  });

  it('findMany delegates query to service', async () => {
    const query = { limit: 50, offset: 0 };
    await controller.findMany(query);

    expect(service.findMany).toHaveBeenCalledWith(query);
  });

  it('stats passes optional deviceId', async () => {
    await controller.stats('dev-1');

    expect(service.stats).toHaveBeenCalledWith('dev-1');
  });

  it('aggregate delegates query to service', async () => {
    const query = { bucket: 'hour' } as any;
    await controller.aggregate(query);

    expect(service.aggregate).toHaveBeenCalledWith(query);
  });

  it('topTalkers parses limit string to number', async () => {
    await controller.topTalkers('5');

    expect(service.topTalkers).toHaveBeenCalledWith(5);
  });

  it('topTalkers passes undefined when no limit', async () => {
    await controller.topTalkers();

    expect(service.topTalkers).toHaveBeenCalledWith(undefined);
  });
});
