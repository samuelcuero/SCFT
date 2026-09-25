import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { DeviceCredentialService } from './device-credential.service';
import { ConfigService } from '@nestjs/config';
import type { Environment } from '../config/environment';

@Injectable()
export class DevicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly credentials: DeviceCredentialService,
    private readonly configuration: ConfigService<Environment, true>,
  ) {}

  async provision(input: { serie: string; vehiculoId?: string }) {
    const key = this.credentials.generate();
    if (input.vehiculoId) await this.requireVehicle(input.vehiculoId);
    try {
      const device = await this.prisma.client.dispositivo.create({
        data: {
          serie: input.serie.trim(),
          credencialHash: this.credentials.hash(key),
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
    if (vehicleId) await this.requireVehicle(vehicleId);
    try {
      const updated = await this.prisma.client.dispositivo.update({ where: { id }, data: { vehiculoId: vehicleId ? BigInt(vehicleId) : null } });
      return { id: updated.id.toString(), vehiculoId: updated.vehiculoId?.toString() ?? null };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('El vehículo ya tiene un dispositivo asociado');
      throw error;
    }
  }

  async getCurrent(credential: string | undefined) {
    const device = await this.credentials.authenticate(credential);
    const publicApiUrl = this.configuration.get('PUBLIC_API_URL', { infer: true }).replace(/\/$/, '');
    return {
      id: device.id.toString(),
      serie: device.serie,
      active: device.activo,
      lastSeenAt: device.lastSeenAt?.toISOString() ?? null,
      vehicle: device.vehiculo ? { ...device.vehiculo, id: device.vehiculo.id.toString() } : null,
      telemetry: {
        intervalSeconds: this.configuration.get('TELEMETRY_INTERVAL_SECONDS', { infer: true }),
        accuracy: 'HIGH' as const,
        ingestionUrl: `${publicApiUrl}/telemetry/osmand`,
      },
    };
  }

  async rotateCredential(id: bigint) {
    await this.requireDevice(id);
    const key = this.credentials.generate();
    const device = await this.prisma.client.dispositivo.update({
      where: { id },
      data: { credencialHash: this.credentials.hash(key), activo: true },
    });
    return {
      id: device.id.toString(),
      deviceKey: key,
      warning: 'Guarde esta clave: la credencial anterior dejó de ser válida y esta no volverá a mostrarse.',
    };
  }

  async revoke(id: bigint) {
    await this.requireDevice(id);
    const device = await this.prisma.client.dispositivo.update({
      where: { id },
      data: { activo: false },
    });
    return { id: device.id.toString(), active: device.activo };
  }

  private async requireVehicle(vehicleId: string) {
    const vehicle = await this.prisma.client.vehiculo.findUnique({
      where: { id: BigInt(vehicleId) },
      select: { id: true },
    });
    if (!vehicle) throw new NotFoundException(`Vehículo ${vehicleId} no encontrado`);
  }

  private async requireDevice(id: bigint) {
    const device = await this.prisma.client.dispositivo.findUnique({ where: { id }, select: { id: true } });
    if (!device) throw new NotFoundException(`Dispositivo ${id} no encontrado`);
  }
}
