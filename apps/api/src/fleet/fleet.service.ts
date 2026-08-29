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

    return vehicles.map((v) => ({
      ...v,
      id: v.id.toString(),
      conductorId: v.conductorId?.toString() || null,
      odometroActualKm: v.odometroActualKm.toNumber(),
      odometroInicialKm: v.odometroInicialKm.toNumber(),
    }));
  }

  async findOne(id: number) {
    const v = await this.prismaService.client.vehiculo.findUnique({
      where: { id },
      include: { conductor: true, dispositivo: true },
    });

    if (!v) throw new NotFoundException(`Vehículo con ID ${id} no encontrado`);

    return {
      ...v,
      id: v.id.toString(),
      conductorId: v.conductorId?.toString() || null,
      odometroActualKm: v.odometroActualKm.toNumber(),
      odometroInicialKm: v.odometroInicialKm.toNumber(),
    };
  }

  async create(dto: CreateVehicleDto) {
    const created = await this.prismaService.client.vehiculo.create({
      data: {
        placa: dto.placa,
        marca: dto.marca,
        modelo: dto.modelo,
        tipo: dto.tipo,
        anio: dto.anio,
        odometroInicialKm: dto.odometroInicialKm || 0,
        odometroActualKm: dto.odometroInicialKm || 0,
        estado: 'DISPONIBLE',
      },
    });

    return {
      ...created,
      id: created.id.toString(),
      odometroActualKm: created.odometroActualKm.toNumber(),
      odometroInicialKm: created.odometroInicialKm.toNumber(),
    };
  }
}
