import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class FlowRecordGeoFields1794052800000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumns('flow_records', [
      new TableColumn({ name: 'srcCountry', type: 'varchar', isNullable: true }),
      new TableColumn({ name: 'dstCountry', type: 'varchar', isNullable: true }),
      new TableColumn({ name: 'srcLatitude', type: 'float', isNullable: true }),
      new TableColumn({ name: 'srcLongitude', type: 'float', isNullable: true }),
      new TableColumn({ name: 'dstLatitude', type: 'float', isNullable: true }),
      new TableColumn({ name: 'dstLongitude', type: 'float', isNullable: true }),
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('flow_records', 'dstLongitude');
    await queryRunner.dropColumn('flow_records', 'dstLatitude');
    await queryRunner.dropColumn('flow_records', 'srcLongitude');
    await queryRunner.dropColumn('flow_records', 'srcLatitude');
    await queryRunner.dropColumn('flow_records', 'dstCountry');
    await queryRunner.dropColumn('flow_records', 'srcCountry');
  }
}
