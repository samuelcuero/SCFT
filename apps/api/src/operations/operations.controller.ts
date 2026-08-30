import { Controller, Get, Post, Put, Patch, Param, Body, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { OperationsService } from './operations.service';
import { CreateTripSchema, UpdateTripSchema } from './dto/trip.dto';
import { ZodError } from 'zod';
import { BadRequestException } from '@nestjs/common';

@ApiTags('operations')
@Controller('trips')
export class OperationsController {
  constructor(private readonly operationsService: OperationsService) {}

  @Get()
  @ApiOperation({ summary: 'List all trips' })
  @ApiQuery({ name: 'estado', required: false, enum: ['PROGRAMADO', 'EN_CURSO', 'FINALIZADO', 'CANCELADO'] })
  @ApiResponse({ status: 200, description: 'List of trips' })
  async findAll(@Query('estado') estado?: string) {
    return this.operationsService.findAll(estado);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get trip by ID' })
  @ApiResponse({ status: 200, description: 'Trip found' })
  @ApiResponse({ status: 404, description: 'Trip not found' })
  async findOne(@Param('id') id: string) {
    return this.operationsService.findOne(Number(id));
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

  @Put(':id')
  @ApiOperation({ summary: 'Update a trip' })
  @ApiResponse({ status: 200, description: 'Trip updated' })
  async update(@Param('id') id: string, @Body() body: unknown) {
    try {
      const dto = UpdateTripSchema.parse(body);
      return this.operationsService.update(Number(id), dto);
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
  async start(@Param('id') id: string) {
    return this.operationsService.startTrip(Number(id));
  }

  @Patch(':id/finish')
  @ApiOperation({ summary: 'Finish a trip (EN_CURSO → FINALIZADO)' })
  @ApiResponse({ status: 200, description: 'Trip finished' })
  async finish(@Param('id') id: string, @Body('kmFinal') kmFinal: number) {
    return this.operationsService.finishTrip(Number(id), kmFinal);
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel a trip' })
  @ApiResponse({ status: 200, description: 'Trip cancelled' })
  async cancel(@Param('id') id: string) {
    return this.operationsService.cancelTrip(Number(id));
  }
}
