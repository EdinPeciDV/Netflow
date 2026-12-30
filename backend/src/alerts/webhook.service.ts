import { Injectable, Logger } from '@nestjs/common';
import { AlertEvent } from './entities/alert-event.entity';

@Injectable()
export class WebhookService {
  private readonly logger = new Logger(WebhookService.name);

  async fire(webhookUrl: string, event: AlertEvent): Promise<boolean> {
    const payload = {
      alertEventId: event.id,
      alertRuleId: event.alertRuleId,
      deviceId: event.deviceId,
      metric: event.metric,
      value: event.value,
      triggeredAt: event.triggeredAt,
    };

    try {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) {
        this.logger.warn(`Webhook ${webhookUrl} returned ${res.status}`);
        return false;
      }
      this.logger.log(`Webhook delivered to ${webhookUrl}`);
      return true;
    } catch (err) {
      this.logger.warn(`Webhook ${webhookUrl} failed: ${(err as Error).message}`);
      return false;
    }
  }
}
