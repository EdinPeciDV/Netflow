import { MigrationInterface, QueryRunner } from 'typeorm';

export class AlertRuleWebhookUrl1794139200000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "alert_rules"
      ADD COLUMN "webhookUrl" varchar(2048) DEFAULT NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "alert_rules" DROP COLUMN "webhookUrl"`);
  }
}
