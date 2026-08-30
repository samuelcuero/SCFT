import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { FleetService } from './fleet.service';
import { CreateVehicleDto } from '@sctf/shared-types';

@ApiTags('fleet')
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
  async findOne(@Param('id') id: string) {
    return this.fleetService.findOne(Number(id));
  }

  @Post()
  @ApiOperation({ summary: 'Create a new vehicle' })
  @ApiResponse({ status: 201, description: 'Vehicle created' })
  async create(@Body() dto: CreateVehicleDto) {
    return this.fleetService.create(dto);
  }
}
