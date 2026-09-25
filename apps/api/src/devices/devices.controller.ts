import { BadRequestException, Body, Controller, Get, Headers, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { z, ZodError } from 'zod';
import { ParseBigIntIdPipe } from '../common/pipes/parse-bigint-id.pipe';
import { DevicesService } from './devices.service';
import { DecimalIdSchema } from '../common/validation/decimal-id.schema';
import { Public } from '../auth/public.decorator';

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

  @Get('me')
  @Public()
  @ApiSecurity('deviceKey')
  @ApiOperation({ summary: 'Validate a device key and return mobile tracking configuration' })
  current(@Headers('x-device-key') deviceKey: string | undefined) {
    return this.service.getCurrent(deviceKey);
  }

  @Patch(':id/vehicle')
  @ApiOperation({ summary: 'Associate or disassociate a device and vehicle' })
  associate(@Param('id', ParseBigIntIdPipe) id: bigint, @Body() body: unknown) {
    return this.parse(body, AssociateDeviceSchema, (value) => this.service.associateVehicle(id, value.vehiculoId));
  }

  @Post(':id/rotate-key')
  @HttpCode(200)
  @ApiOperation({ summary: 'Rotate a device credential and return it once' })
  rotate(@Param('id', ParseBigIntIdPipe) id: bigint) {
    return this.service.rotateCredential(id);
  }

  @Post(':id/revoke')
  @HttpCode(200)
  @ApiOperation({ summary: 'Revoke a device credential' })
  revoke(@Param('id', ParseBigIntIdPipe) id: bigint) {
    return this.service.revoke(id);
  }

  private parse<T>(body: unknown, schema: z.ZodType<T>, next: (value: T) => unknown) {
    try { return next(schema.parse(body)); }
    catch (error) {
      if (error instanceof ZodError) throw new BadRequestException({ message: 'Validación fallida', errors: error.issues });
      throw error;
    }
  }
}
