import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { HealthService, HealthCheckResult } from './health.service';
import { Public } from '../auth/public.decorator';

@ApiTags('health')
@Controller('health')
@Public()
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Deprecated readiness alias', deprecated: true })
  @ApiResponse({ status: 200, description: 'Service is healthy' })
  @ApiResponse({ status: 503, description: 'Service is unhealthy' })
  async check(): Promise<HealthCheckResult> {
    return this.requireReady();
  }

  @Get('live')
  @ApiOperation({ summary: 'Process liveness without dependency access' })
  @ApiResponse({ status: 200, description: 'Process is live' })
  live() { return this.healthService.live(); }

  @Get('ready')
  @ApiOperation({ summary: 'Database and exact migration readiness' })
  @ApiResponse({ status: 200, description: 'Service is ready' })
  @ApiResponse({ status: 503, description: 'Database unavailable or migration state differs' })
  async ready() { return this.requireReady(); }

  private async requireReady() {
    const result = await this.healthService.ready();
    if (result.status !== 'ok') throw new ServiceUnavailableException({ message: 'SCTF API is not ready', readiness: result });
    return result;
  }
}
