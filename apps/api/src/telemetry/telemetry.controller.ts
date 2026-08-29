import { Controller, Post, Get, Param, Body } from '@nestjs/common';
import { TelemetryService } from './telemetry.service';
import { TelemetryMessageDto } from '@sctf/shared-types';

@Controller('telemetry')
export class TelemetryController {
  constructor(private readonly telemetryService: TelemetryService) {}

  @Post()
  async ingest(@Body() dto: TelemetryMessageDto) {
    return this.telemetryService.ingest(dto);
  }

  @Get('vehicles/:id/latest')
  async getLatest(@Param('id') id: string) {
    return this.telemetryService.getLatestPosition(Number(id));
  }
}
