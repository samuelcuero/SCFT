import { BadRequestException, Controller, Get, Post, Body, Param } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { FleetService } from './fleet.service';
import { CreateVehicleDto } from '@sctf/shared-types';
import { ParseBigIntIdPipe } from '../common/pipes/parse-bigint-id.pipe';
import { z, ZodError } from 'zod';

const CreateVehicleSchema = z.object({
  placa: z.string().trim().min(3).max(20),
  marca: z.string().trim().min(1).max(80),
  modelo: z.string().trim().min(1).max(80),
  tipo: z.string().trim().min(1).max(40),
  anio: z.number().int().min(1900).max(new Date().getFullYear() + 1),
  odometroInicialKm: z.number().min(0).optional(),
});

@ApiTags('fleet')
@ApiBearerAuth('managementToken')
@Controller('vehicles')
export class FleetController {
  constructor(private readonly fleetService: FleetService) {}

  @Get()
  @ApiOperation({ summary: 'List all active vehicles' })
  @ApiResponse({ status: 200, description: 'List of vehicles' })
  async findAll() {
    return this.fleetService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get vehicle by ID' })
  @ApiResponse({ status: 200, description: 'Vehicle found' })
  @ApiResponse({ status: 404, description: 'Vehicle not found' })
  async findOne(@Param('id', ParseBigIntIdPipe) id: bigint) {
    return this.fleetService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new vehicle' })
  @ApiResponse({ status: 201, description: 'Vehicle created' })
  async create(@Body() body: unknown) {
    try {
      return this.fleetService.create(CreateVehicleSchema.parse(body) as CreateVehicleDto);
    } catch (error) {
      if (error instanceof ZodError) throw new BadRequestException({ message: 'Validación fallida', errors: error.issues });
      throw error;
    }
  }
}
