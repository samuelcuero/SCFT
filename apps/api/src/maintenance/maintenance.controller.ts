import { Controller, Get, Post, Param, Body, Query, BadRequestException } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { MaintenanceService } from './maintenance.service';
import { CreateMaintenancePlanSchema, RegisterMaintenanceSchema } from './dto/maintenance.dto';
import { ZodError } from 'zod';
import { ParseBigIntIdPipe } from '../common/pipes/parse-bigint-id.pipe';
import { DecimalIdSchema } from '../common/validation/decimal-id.schema';

@ApiTags('maintenance')
@ApiBearerAuth('managementToken')
@Controller('maintenance')
export class MaintenanceController {
  constructor(private readonly maintenanceService: MaintenanceService) {}

  @Get('plans')
  @ApiOperation({ summary: 'List maintenance plans' })
  @ApiQuery({ name: 'vehiculoId', required: false, type: String, description: 'Positive decimal ID' })
  @ApiResponse({ status: 200, description: 'List of maintenance plans' })
  async getPlans(@Query('vehiculoId') vehiculoId?: string) {
    if (vehiculoId === undefined) return this.maintenanceService.getPlans();
    const parsed = DecimalIdSchema.safeParse(vehiculoId);
    if (!parsed.success) throw new BadRequestException({ message: 'vehiculoId inválido', errors: parsed.error.issues });
    return this.maintenanceService.getPlans(BigInt(parsed.data));
  }

  @Post('plans')
  @ApiOperation({ summary: 'Create a maintenance plan' })
  @ApiResponse({ status: 201, description: 'Plan created' })
  async createPlan(@Body() body: unknown) {
    try {
      const dto = CreateMaintenancePlanSchema.parse(body);
      return this.maintenanceService.createPlan(dto);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new BadRequestException({ message: 'Validación fallida', errors: error.issues });
      }
      throw error;
    }
  }

  @Get('vehicles/:id/history')
  @ApiOperation({ summary: 'Get maintenance history for a vehicle' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Maintenance history' })
  async getHistory(@Param('id', ParseBigIntIdPipe) id: bigint, @Query('limit') limit?: string) {
    return this.maintenanceService.getMaintenanceHistory(id, limit);
  }

  @Post('register')
  @ApiOperation({ summary: 'Register a completed maintenance' })
  @ApiResponse({ status: 201, description: 'Maintenance registered' })
  async register(@Body() body: unknown) {
    try {
      const dto = RegisterMaintenanceSchema.parse(body);
      // TODO: obtener userId del token JWT
      return this.maintenanceService.registerMaintenance(dto, 1n);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new BadRequestException({ message: 'Validación fallida', errors: error.issues });
      }
      throw error;
    }
  }

  @Get('alerts')
  @ApiOperation({ summary: 'List alerts' })
  @ApiQuery({ name: 'estado', required: false, enum: ['PENDIENTE', 'ATENDIDA', 'DESCARTADA'] })
  @ApiResponse({ status: 200, description: 'List of alerts' })
  async getAlerts(@Query('estado') estado?: string) {
    return this.maintenanceService.getAlerts(estado);
  }

  @Post('alerts/:id/attend')
  @ApiOperation({ summary: 'Attend an alert' })
  @ApiResponse({ status: 200, description: 'Alert attended' })
  async attendAlert(@Param('id', ParseBigIntIdPipe) id: bigint) {
    // TODO: obtener userId del token JWT
    return this.maintenanceService.attendAlert(id, 1n);
  }
}
