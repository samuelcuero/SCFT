import { BadRequestException, Body, Controller, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z, ZodError } from 'zod';
import { ParseBigIntIdPipe } from '../common/pipes/parse-bigint-id.pipe';
import { DevicesService } from './devices.service';
import { DecimalIdSchema } from '../common/validation/decimal-id.schema';

const ProvisionDeviceSchema = z.object({ serie: z.string().trim().min(3).max(100), vehiculoId: DecimalIdSchema.optional() });
const AssociateDeviceSchema = z.object({ vehiculoId: DecimalIdSchema.nullable() });

@ApiTags('devices')
@ApiBearerAuth('managementToken')
@Controller('devices')
export class DevicesController {
  constructor(private readonly service: DevicesService) {}

  @Post()
  @ApiOperation({ summary: 'Provision a device; the plaintext key is returned once' })
  provision(@Body() body: unknown) { return this.parse(body, ProvisionDeviceSchema, (value) => this.service.provision(value)); }

  @Patch(':id/vehicle')
  @ApiOperation({ summary: 'Associate or disassociate a device and vehicle' })
  associate(@Param('id', ParseBigIntIdPipe) id: bigint, @Body() body: unknown) {
    return this.parse(body, AssociateDeviceSchema, (value) => this.service.associateVehicle(id, value.vehiculoId));
  }

  private parse<T>(body: unknown, schema: z.ZodType<T>, next: (value: T) => unknown) {
    try { return next(schema.parse(body)); }
    catch (error) {
      if (error instanceof ZodError) throw new BadRequestException({ message: 'Validación fallida', errors: error.issues });
      throw error;
    }
  }
}
