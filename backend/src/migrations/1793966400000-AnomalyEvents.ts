import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class AnomalyEvents1793966400000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'anomaly_events',
        columns: [
          { name: 'id', type: 'uuid', isPrimary: true, generationStrategy: 'uuid', default: 'uuid_generate_v4()' },
          { name: 'deviceId', type: 'uuid' },
          { name: 'metric', type: 'varchar' },
          { name: 'value', type: 'float' },
          { name: 'mean', type: 'float' },
          { name: 'stdDev', type: 'float' },
          { name: 'zScore', type: 'float' },
          { name: 'status', type: 'varchar', default: "'detected'" },
          { name: 'detectedAt', type: 'timestamptz', default: 'now()' },
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'anomaly_events',
      new TableForeignKey({
        columnNames: ['deviceId'],
        referencedTableName: 'devices',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('anomaly_events');
  }
}
