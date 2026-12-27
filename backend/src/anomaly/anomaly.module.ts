import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FlowRecord } from '../flows/entities/flow-record.entity';
import { Device } from '../devices/entities/device.entity';
import { AnomalyEvent } from './entities/anomaly-event.entity';
import { AnomalyController } from './anomaly.controller';
import { AnomalyService } from './anomaly.service';

@Module({
  imports: [TypeOrmModule.forFeature([AnomalyEvent, FlowRecord, Device])],
  controllers: [AnomalyController],
  providers: [AnomalyService],
  exports: [AnomalyService],
})
export class AnomalyModule {}
