import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual } from 'typeorm';
import { FlowRecord } from '../flows/entities/flow-record.entity';
import { AnomalyEvent } from './entities/anomaly-event.entity';
import { Device } from '../devices/entities/device.entity';

export interface AnomalyResult {
  metric: string;
  value: number;
  mean: number;
  stdDev: number;
  zScore: number;
  isAnomaly: boolean;
}

@Injectable()
export class AnomalyService {
  private readonly logger = new Logger(AnomalyService.name);
  private readonly Z_THRESHOLD = 3.0;
  private readonly WINDOW_HOURS = 24;

  constructor(
    @InjectRepository(FlowRecord)
    private readonly flowsRepo: Repository<FlowRecord>,
    @InjectRepository(AnomalyEvent)
    private readonly anomalyRepo: Repository<AnomalyEvent>,
    @InjectRepository(Device)
    private readonly devicesRepo: Repository<Device>,
  ) {}

  async analyzeDevice(deviceId: string): Promise<AnomalyResult[]> {
    const windowStart = new Date(Date.now() - this.WINDOW_HOURS * 60 * 60 * 1000);

    const rows = await this.flowsRepo
      .createQueryBuilder('fr')
      .select('SUM(fr.bytes)', 'totalBytes')
      .addSelect('SUM(fr.packets)', 'totalPackets')
      .addSelect('COUNT(fr.id)', 'flowCount')
      .addSelect(`date_trunc('hour', fr."startTime")`, 'bucket')
      .leftJoin('fr.device', 'device')
      .where('device.id = :deviceId', { deviceId })
      .andWhere('fr.startTime >= :windowStart', { windowStart })
      .groupBy(`date_trunc('hour', fr."startTime")`)
      .getRawMany();

    if (rows.length < 3) return [];

    const results: AnomalyResult[] = [];
    const metrics = [
      { key: 'totalBytes', label: 'bytes_per_hour' },
      { key: 'totalPackets', label: 'packets_per_hour' },
      { key: 'flowCount', label: 'flows_per_hour' },
    ];

    for (const { key, label } of metrics) {
      const values = rows.map((r) => parseFloat(r[key] ?? '0'));
      const result = this.computeZScore(label, values);
      results.push(result);

      if (result.isAnomaly) {
        const device = await this.devicesRepo.findOne({ where: { id: deviceId } });
        if (device) {
          await this.anomalyRepo.save(
            this.anomalyRepo.create({
              device,
              metric: label,
              value: result.value,
              mean: result.mean,
              stdDev: result.stdDev,
              zScore: result.zScore,
            }),
          );
          this.logger.warn(
            `Anomaly detected: device=${deviceId} metric=${label} z=${result.zScore.toFixed(2)}`,
          );
        }
      }
    }

    return results;
  }

  private computeZScore(metric: string, values: number[]): AnomalyResult {
    const latest = values[values.length - 1];
    const mean = values.reduce((s, v) => s + v, 0) / values.length;
    const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length;
    const stdDev = Math.sqrt(variance);

    const zScore = stdDev === 0 ? 0 : Math.abs((latest - mean) / stdDev);

    return {
      metric,
      value: latest,
      mean: parseFloat(mean.toFixed(2)),
      stdDev: parseFloat(stdDev.toFixed(2)),
      zScore: parseFloat(zScore.toFixed(2)),
      isAnomaly: zScore > this.Z_THRESHOLD,
    };
  }

  async findRecent(deviceId?: string, limit = 20): Promise<AnomalyEvent[]> {
    const qb = this.anomalyRepo
      .createQueryBuilder('ae')
      .leftJoinAndSelect('ae.device', 'device')
      .orderBy('ae.detectedAt', 'DESC')
      .take(limit);

    if (deviceId) {
      qb.where('device.id = :deviceId', { deviceId });
    }

    return qb.getMany();
  }
}
