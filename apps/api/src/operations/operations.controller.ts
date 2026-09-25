import { Controller, Get, Post, Patch, Param, Body, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { OperationsService } from './operations.service';
import { CreateTripSchema } from './dto/trip.dto';
import { ZodError } from 'zod';
import { BadRequestException } from '@nestjs/common';
import { ParseBigIntIdPipe } from '../common/pipes/parse-bigint-id.pipe';
import { z } from 'zod';

const FinishTripSchema = z.object({ kmFinal: z.number().min(0) });
const TripStateSchema = z.enum(['PROGRAMADO', 'EN_CURSO', 'FINALIZADO', 'CANCELADO']);

@ApiTags('operations')
@ApiBearerAuth('managementToken')
@Controller('trips')
export class OperationsController {
  constructor(private readonly operationsService: OperationsService) {}

  @Get()
  @ApiOperation({ summary: 'List all trips' })
  @ApiQuery({ name: 'estado', required: false, enum: ['PROGRAMADO', 'EN_CURSO', 'FINALIZADO', 'CANCELADO'] })
  @ApiResponse({ status: 200, description: 'List of trips' })
  async findAll(@Query('estado') estado?: string) {
    if (estado === undefined) return this.operationsService.findAll();
    const parsed = TripStateSchema.safeParse(estado);
    if (!parsed.success) throw new BadRequestException('estado de viaje inválido');
    return this.operationsService.findAll(parsed.data);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get trip by ID' })
  @ApiResponse({ status: 200, description: 'Trip found' })
  @ApiResponse({ status: 404, description: 'Trip not found' })
  async findOne(@Param('id', ParseBigIntIdPipe) id: bigint) {
    return this.operationsService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new trip' })
  @ApiResponse({ status: 201, description: 'Trip created' })
  @ApiResponse({ status: 400, description: 'Invalid payload or vehicle not available' })
  async create(@Body() body: unknown) {
    try {
      const dto = CreateTripSchema.parse(body);
      return this.operationsService.create(dto);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new BadRequestException({ message: 'Validación fallida', errors: error.issues });
      }
      throw error;
    }
  }

  @Patch(':id/start')
  @ApiOperation({ summary: 'Start a trip (PROGRAMADO → EN_CURSO)' })
  @ApiResponse({ status: 200, description: 'Trip started' })
  async start(@Param('id', ParseBigIntIdPipe) id: bigint) {
    return this.operationsService.startTrip(id);
  }

  @Patch(':id/finish')
  @ApiOperation({ summary: 'Finish a trip (EN_CURSO → FINALIZADO)' })
  @ApiResponse({ status: 200, description: 'Trip finished' })
  async finish(@Param('id', ParseBigIntIdPipe) id: bigint, @Body() body: unknown) {
    try {
      return this.operationsService.finishTrip(id, FinishTripSchema.parse(body).kmFinal);
    } catch (error) {
      if (error instanceof ZodError) throw new BadRequestException({ message: 'Validación fallida', errors: error.issues });
      throw error;
    }
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel a trip' })
  @ApiResponse({ status: 200, description: 'Trip cancelled' })
  async cancel(@Param('id', ParseBigIntIdPipe) id: bigint) {
    return this.operationsService.cancelTrip(id);
  }
}
