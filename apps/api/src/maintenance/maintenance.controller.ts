import { Controller, Get, Post, Param, Body, Query, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { MaintenanceService } from './maintenance.service';
import { CreateMaintenancePlanSchema, RegisterMaintenanceSchema } from './dto/maintenance.dto';
import { ZodError } from 'zod';

@ApiTags('maintenance')
@Controller('maintenance')
export class MaintenanceController {
  constructor(private readonly maintenanceService: MaintenanceService) {}

  @Get('plans')
  @ApiOperation({ summary: 'List maintenance plans' })
  @ApiQuery({ name: 'vehiculoId', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'List of maintenance plans' })
  async getPlans(@Query('vehiculoId') vehiculoId?: string) {
    return this.maintenanceService.getPlans(vehiculoId ? Number(vehiculoId) : undefined);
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
  async getHistory(@Param('id') id: string, @Query('limit') limit?: string) {
    return this.maintenanceService.getMaintenanceHistory(Number(id), limit ? Number(limit) : 20);
  }

  @Post('register')
  @ApiOperation({ summary: 'Register a completed maintenance' })
  @ApiResponse({ status: 201, description: 'Maintenance registered' })
  async register(@Body() body: unknown) {
    try {
      const dto = RegisterMaintenanceSchema.parse(body);
      // TODO: obtener userId del token JWT
      return this.maintenanceService.registerMaintenance(dto, 1);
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
  async attendAlert(@Param('id') id: string) {
    // TODO: obtener userId del token JWT
    return this.maintenanceService.attendAlert(Number(id), 1);
  }
}
