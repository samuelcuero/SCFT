import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { FleetService } from './fleet.service';
import { CreateVehicleDto } from '@sctf/shared-types';

@Controller('vehicles')
export class FleetController {
  constructor(private readonly fleetService: FleetService) {}

  @Get()
  async findAll() {
    return this.fleetService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.fleetService.findOne(Number(id));
  }

  @Post()
  async create(@Body() dto: CreateVehicleDto) {
    return this.fleetService.create(dto);
  }
}
