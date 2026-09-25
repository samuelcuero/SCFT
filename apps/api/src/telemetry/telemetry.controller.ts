import { Controller, Post, Get, Param, Body, Query, BadRequestException, Headers, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiBearerAuth, ApiSecurity, ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBody, ApiConsumes } from '@nestjs/swagger';
import { TelemetryService } from './telemetry.service';
import { TelemetryPositionSchema, TelemetryBatchSchema } from './dto/telemetry.dto';
import { ZodError } from 'zod';
import { ParseBigIntIdPipe } from '../common/pipes/parse-bigint-id.pipe';
import { Public } from '../auth/public.decorator';

@ApiTags('telemetry')
@Controller('telemetry')
export class TelemetryController {
  constructor(private readonly telemetryService: TelemetryService) {}

  @Post('osmand')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Traccar Client SDK OsmAnd form upload' })
  @ApiConsumes('application/x-www-form-urlencoded')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['id', 'timestamp', 'lat', 'lon', 'accuracy'],
      properties: {
        id: { type: 'string', description: 'Opaque device credential (SDK deviceId)' },
        timestamp: { type: 'string', description: 'Epoch seconds, epoch milliseconds, or ISO 8601' },
        lat: { type: 'number', minimum: -90, maximum: 90 },
        lon: { type: 'number', minimum: -180, maximum: 180 },
        accuracy: { type: 'number', minimum: 0, maximum: 10000, description: 'Horizontal accuracy in metres' },
        valid: { type: 'string', enum: ['true', 'false', '1', '0'] },
        speed: { type: 'number', minimum: 0, maximum: 270, description: 'Speed in knots' },
        bearing: { type: 'number', minimum: 0, maximum: 360 },
        altitude: { type: 'number', minimum: -500, maximum: 10000 },
        batt: { type: 'number', minimum: 0, maximum: 100 },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Position durably received, duplicate acknowledged, or quality-rejected' })
  @ApiResponse({ status: 400, description: 'Malformed OsmAnd position' })
  @ApiResponse({ status: 401, description: 'Unknown or revoked tracker credential' })
  ingestOsmAndForm(@Body() body: Record<string, unknown>) {
    // SDK 1.0.11 uses submitForm: POST with URL-encoded fields in the body.
    return this.telemetryService.ingestOsmAnd(body);
  }

  @Get('osmand')
  @Public()
  @ApiSecurity('trackerCredential')
  @ApiOperation({ summary: 'OsmAnd query ingress for legacy clients' })
  @ApiQuery({ name: 'id', required: true, description: 'Opaque device credential' })
  @ApiQuery({ name: 'timestamp', required: true, description: 'Epoch seconds, epoch milliseconds, or ISO 8601' })
  @ApiQuery({ name: 'lat', required: true, type: Number })
  @ApiQuery({ name: 'lon', required: true, type: Number })
  @ApiQuery({ name: 'accuracy', required: true, type: Number, description: 'Horizontal accuracy in metres' })
  @ApiQuery({ name: 'valid', required: false, schema: { oneOf: [{ type: 'boolean' }, { type: 'integer', enum: [0, 1] }] } })
  @ApiQuery({ name: 'speed', required: false, type: Number, description: 'Speed in knots' })
  @ApiQuery({ name: 'bearing', required: false, type: Number, description: 'Heading in degrees' })
  @ApiQuery({ name: 'altitude', required: false, type: Number, description: 'Altitude in metres' })
  @ApiQuery({ name: 'batt', required: false, type: Number, description: 'Battery percentage' })
  @ApiResponse({ status: 200, description: 'Position durably received, duplicate acknowledged, or quality-rejected' })
  @ApiResponse({ status: 400, description: 'Malformed OsmAnd position' })
  @ApiResponse({ status: 401, description: 'Unknown or revoked tracker credential' })
  ingestOsmAnd(@Query() query: Record<string, unknown>) {
    return this.telemetryService.ingestOsmAnd(query);
  }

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
