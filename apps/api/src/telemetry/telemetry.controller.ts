import { Controller, Post, Get, Param, Body, Query, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { TelemetryService } from './telemetry.service';
import { TelemetryPositionSchema, TelemetryBatchSchema } from './dto/telemetry.dto';
import { ZodError } from 'zod';

@ApiTags('telemetry')
@Controller('telemetry')
export class TelemetryController {
  constructor(private readonly telemetryService: TelemetryService) {}

  @Post('positions')
  @ApiOperation({ summary: 'Ingest a single telemetry position' })
  @ApiResponse({ status: 201, description: 'Position ingested' })
  @ApiResponse({ status: 400, description: 'Invalid payload' })
  async ingestPosition(@Body() body: unknown) {
    try {
      const dto = TelemetryPositionSchema.parse(body);
      return this.telemetryService.ingest(dto);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new BadRequestException({
          message: 'Validación fallida',
          errors: error.issues,
        });
      }
      throw error;
    }
  }

  @Post('positions/batch')
  @ApiOperation({ summary: 'Ingest a batch of telemetry positions (max 100)' })
  @ApiResponse({ status: 201, description: 'Batch ingested' })
  @ApiResponse({ status: 400, description: 'Invalid payload' })
  async ingestBatch(@Body() body: unknown) {
    try {
      const dto = TelemetryBatchSchema.parse(body);
      return this.telemetryService.ingestBatch(dto.positions);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new BadRequestException({
          message: 'Validación fallida',
          errors: error.issues,
        });
      }
      throw error;
    }
  }

  @Get('vehicles/:id/latest')
  @ApiOperation({ summary: 'Get latest position for a vehicle' })
  @ApiResponse({ status: 200, description: 'Latest position' })
  @ApiResponse({ status: 404, description: 'No position found' })
  async getLatest(@Param('id') id: string) {
    return this.telemetryService.getLatestPosition(Number(id));
  }

  @Get('vehicles/:id/history')
  @ApiOperation({ summary: 'Get position history for a vehicle' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Position history' })
  async getHistory(
    @Param('id') id: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.telemetryService.getPositionHistory(
      Number(id),
      limit ? Number(limit) : 50,
      offset ? Number(offset) : 0,
    );
  }
}
