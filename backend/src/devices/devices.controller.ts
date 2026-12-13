import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Request,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ClassSerializerInterceptor } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { User } from '../users/entities/user.entity';
import { RegisterDeviceDto } from './dto/register-device.dto';
import { DevicesService } from './devices.service';

@ApiTags('Devices')
@ApiBearerAuth()
@Controller('devices')
@UseGuards(JwtAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class DevicesController {
  constructor(private readonly devicesService: DevicesService) {}

  @Post()
  @ApiOperation({ summary: 'Register a new device' })
  @ApiResponse({ status: 201, description: 'Device created' })
  create(
    @Body() dto: RegisterDeviceDto,
    @Request() req: { user: User },
  ) {
    return this.devicesService.create(dto, req.user);
  }

  @Get()
  @ApiOperation({ summary: 'List devices visible to the current user' })
  @ApiResponse({ status: 200, description: 'Array of devices' })
  findAll(@Request() req: { user: User }) {
    return this.devicesService.findAllForUser(req.user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single device by ID' })
  @ApiResponse({ status: 200, description: 'Device found' })
  @ApiResponse({ status: 404, description: 'Device not found' })
  findOne(@Param('id') id: string, @Request() req: { user: User }) {
    return this.devicesService.findOne(id, req.user);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a device' })
  @ApiResponse({ status: 204, description: 'Device removed' })
  @ApiResponse({ status: 404, description: 'Device not found' })
  remove(@Param('id') id: string, @Request() req: { user: User }) {
    return this.devicesService.remove(id, req.user);
  }
}
