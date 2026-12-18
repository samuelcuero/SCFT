import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateVehicleDto } from '@sctf/shared-types';

@Injectable()
export class FleetService {
  constructor(private prismaService: PrismaService) {}

  async findAll() {
    const vehicles = await this.prismaService.client.vehiculo.findMany({
      where: { activo: true },
      include: { conductor: true, dispositivo: true },
    });

    return vehicles.map((v) => this.serialize(v));
  }

  async findOne(id: bigint) {
    const v = await this.prismaService.client.vehiculo.findUnique({
      where: { id },
      include: { conductor: true, dispositivo: true },
    });

    if (!v) throw new NotFoundException(`Vehículo con ID ${id} no encontrado`);

    return this.serialize(v);
  }

  async create(dto: CreateVehicleDto) {
    const created = await this.prismaService.client.vehiculo.create({
      data: {
        placa: dto.placa.trim().toUpperCase(),
        marca: dto.marca.trim(),
        modelo: dto.modelo.trim(),
        tipo: dto.tipo.trim(),
        anio: dto.anio,
        odometroInicialKm: dto.odometroInicialKm || 0,
        odometroActualKm: dto.odometroInicialKm || 0,
        estado: 'DISPONIBLE',
      },
    });

    return this.serialize(created);
  }

  private serialize(v: any) {
    return {
      ...v,
      id: v.id.toString(),
      conductorId: v.conductorId?.toString() || null,
      odometroActualKm: v.odometroActualKm.toNumber(),
      odometroInicialKm: v.odometroInicialKm.toNumber(),
      conductor: v.conductor ? {
        ...v.conductor,
        id: v.conductor.id.toString(),
      } : null,
      dispositivo: v.dispositivo ? {
        id: v.dispositivo.id.toString(),
        serie: v.dispositivo.serie,
        tipoFuente: v.dispositivo.tipoFuente,
        fabricante: v.dispositivo.fabricante,
        modelo: v.dispositivo.modelo,
        activo: v.dispositivo.activo,
        vehiculoId: v.dispositivo.vehiculoId?.toString() || null,
        conductorId: v.dispositivo.conductorId?.toString() || null,
        lastSeenAt: v.dispositivo.lastSeenAt ?? null,
        creadoEn: v.dispositivo.creadoEn,
      } : null,
    };
  }
}
