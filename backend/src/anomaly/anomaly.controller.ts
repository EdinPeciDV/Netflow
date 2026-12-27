import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AnomalyService } from './anomaly.service';

@ApiTags('Anomaly Detection')
@ApiBearerAuth()
@Controller('anomalies')
@UseGuards(JwtAuthGuard)
export class AnomalyController {
  constructor(private readonly anomalyService: AnomalyService) {}

  @Get('analyze/:deviceId')
  @ApiOperation({ summary: 'Run anomaly detection for a device' })
  analyze(@Param('deviceId') deviceId: string) {
    return this.anomalyService.analyzeDevice(deviceId);
  }

  @Get()
  @ApiOperation({ summary: 'List recent anomaly events' })
  findRecent(
    @Query('deviceId') deviceId?: string,
    @Query('limit') limit?: string,
  ) {
    return this.anomalyService.findRecent(
      deviceId,
      limit ? parseInt(limit, 10) : undefined,
    );
  }
}
