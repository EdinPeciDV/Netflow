import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { AlertEvent } from './entities/alert-event.entity';
import { AlertRule } from './entities/alert-rule.entity';
import { AlertEventsService } from './alert-events.service';
import { AlertEventsController } from './alert-events.controller';
import { AlertsGateway } from './alerts.gateway';
import { WebhookService } from './webhook.service';

@Module({
  imports: [TypeOrmModule.forFeature([AlertEvent, AlertRule]), AuthModule],
  providers: [AlertEventsService, AlertsGateway, WebhookService],
  controllers: [AlertEventsController],
  exports: [AlertEventsService, AlertsGateway],
})
export class AlertEventsModule {}
