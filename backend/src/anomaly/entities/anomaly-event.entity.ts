import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
} from 'typeorm';
import { Device } from '../../devices/entities/device.entity';

@Entity('anomaly_events')
export class AnomalyEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Device, { onDelete: 'CASCADE' })
  device: Device;

  @Column()
  metric: string;

  @Column('float')
  value: number;

  @Column('float')
  mean: number;

  @Column('float')
  stdDev: number;

  @Column('float')
  zScore: number;

  @Column({ default: 'detected' })
  status: string;

  @CreateDateColumn()
  detectedAt: Date;
}
