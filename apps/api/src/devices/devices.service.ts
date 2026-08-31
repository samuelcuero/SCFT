import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DevicesService {
  constructor(private readonly prisma: PrismaService) {}

  async provision(input: { serie: string; vehiculoId?: string }) {
    const key = `sctf_${randomBytes(32).toString('base64url')}`;
    try {
      const device = await this.prisma.client.dispositivo.create({
        data: {
          serie: input.serie.trim(),
          credencialHash: createHash('sha256').update(key).digest('hex'),
          vehiculoId: input.vehiculoId ? BigInt(input.vehiculoId) : null,
        },
      });
      return { id: device.id.toString(), serie: device.serie, deviceKey: key, warning: 'Guarde esta clave: no volverá a mostrarse.' };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('La serie, credencial o vehículo ya está asociado');
      throw error;
    }
  }

  async associateVehicle(id: bigint, vehicleId: string | null) {
    const device = await this.prisma.client.dispositivo.findUnique({ where: { id } });
    if (!device) throw new NotFoundException(`Dispositivo ${id} no encontrado`);
    try {
      const updated = await this.prisma.client.dispositivo.update({ where: { id }, data: { vehiculoId: vehicleId ? BigInt(vehicleId) : null } });
      return { id: updated.id.toString(), vehiculoId: updated.vehiculoId?.toString() ?? null };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('El vehículo ya tiene un dispositivo asociado');
      throw error;
    }
  }
}
