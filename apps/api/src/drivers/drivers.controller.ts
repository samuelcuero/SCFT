import { BadRequestException, Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z, ZodError } from 'zod';
import { ParseBigIntIdPipe } from '../common/pipes/parse-bigint-id.pipe';
import { DriversService } from './drivers.service';

const CreateDriverSchema = z.object({
  nombre: z.string().trim().min(2).max(120),
  identificacion: z.string().trim().min(3).max(30),
  licencia: z.string().trim().min(3).max(50),
  vencimientoLicencia: z.string().date(),
});

@ApiTags('drivers')
@ApiBearerAuth('managementToken')
@Controller('drivers')
export class DriversController {
  constructor(private readonly service: DriversService) {}

  @Get()
  @ApiOperation({ summary: 'List active drivers' })
  findAll() { return this.service.findAll(); }

  @Get(':id')
  @ApiOperation({ summary: 'Get a driver by ID' })
  findOne(@Param('id', ParseBigIntIdPipe) id: bigint) { return this.service.findOne(id); }

  @Post()
  @ApiOperation({ summary: 'Create a driver' })
  create(@Body() body: unknown) {
    try { return this.service.create(CreateDriverSchema.parse(body)); }
    catch (error) {
      if (error instanceof ZodError) throw new BadRequestException({ message: 'Validación fallida', errors: error.issues });
      throw error;
    }
  }
}
