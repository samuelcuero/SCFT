import { Controller, Post, Get, Param, Body, Query, BadRequestException, Headers, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiBearerAuth, ApiSecurity, ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { TelemetryService } from './telemetry.service';
import { TelemetryPositionSchema, TelemetryBatchSchema } from './dto/telemetry.dto';
import { ZodError } from 'zod';
import { ParseBigIntIdPipe } from '../common/pipes/parse-bigint-id.pipe';
import { Public } from '../auth/public.decorator';

@ApiTags('telemetry')
@Controller('telemetry')
export class TelemetryController {
  constructor(private readonly telemetryService: TelemetryService) {}

  @Post('positions')
  @Public()
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiSecurity('deviceKey')
  @ApiOperation({ summary: 'Ingest a single telemetry position' })
  @ApiResponse({ status: 202, description: 'Position accepted or duplicate acknowledged' })
  @ApiResponse({ status: 400, description: 'Invalid payload' })
  async ingestPosition(@Headers('x-device-key') deviceKey: string | undefined, @Body() body: unknown) {
    try {
      const dto = TelemetryPositionSchema.parse(body);
      return this.telemetryService.ingest(deviceKey, dto);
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
  @Public()
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiSecurity('deviceKey')
  @ApiOperation({ summary: 'Ingest a batch of telemetry positions (max 100)' })
  @ApiResponse({ status: 202, description: 'Batch accepted' })
  @ApiResponse({ status: 400, description: 'Invalid payload' })
  async ingestBatch(@Headers('x-device-key') deviceKey: string | undefined, @Body() body: unknown) {
    try {
      const dto = TelemetryBatchSchema.parse(body);
      return this.telemetryService.ingestBatch(deviceKey, dto.positions);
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
  @ApiBearerAuth('managementToken')
  @ApiOperation({ summary: 'Get latest position for a vehicle' })
  @ApiResponse({ status: 200, description: 'Latest position' })
  @ApiResponse({ status: 404, description: 'No position found' })
  async getLatest(@Param('id', ParseBigIntIdPipe) id: bigint) {
    return this.telemetryService.getLatestPosition(id);
  }

  @Get('vehicles/:id/history')
  @ApiBearerAuth('managementToken')
  @ApiOperation({ summary: 'Get position history for a vehicle' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'cursor', required: false, schema: { type: 'string', format: 'date-time' } })
  @ApiQuery({ name: 'from', required: false, schema: { type: 'string', format: 'date-time' } })
  @ApiQuery({ name: 'to', required: false, schema: { type: 'string', format: 'date-time' } })
  @ApiResponse({ status: 200, description: 'Position history' })
  async getHistory(
    @Param('id', ParseBigIntIdPipe) id: bigint,
    @Query('limit') limit?: string,
    @Query('cursor') cursor?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.telemetryService.getPositionHistory(id, limit, cursor, from, to);
  }

  @Get('vehicles/:id/route')
  @ApiBearerAuth('managementToken')
  @ApiOperation({ summary: 'Get chronological route and cumulative GPS distance' })
  @ApiQuery({ name: 'from', required: false, schema: { type: 'string', format: 'date-time' } })
  @ApiQuery({ name: 'to', required: false, schema: { type: 'string', format: 'date-time' } })
  getRoute(
    @Param('id', ParseBigIntIdPipe) id: bigint,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) { return this.telemetryService.getRoute(id, from, to); }
}
