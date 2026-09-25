import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type CreateDriver = { nombre: string; identificacion: string; licencia: string; vencimientoLicencia: string };

@Injectable()
export class DriversService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const drivers = await this.prisma.client.conductor.findMany({ where: { activo: true }, orderBy: { nombre: 'asc' } });
    return drivers.map(this.serialize);
  }

  async findOne(id: bigint) {
    const driver = await this.prisma.client.conductor.findUnique({ where: { id } });
    if (!driver) throw new NotFoundException(`Conductor ${id} no encontrado`);
    return this.serialize(driver);
  }

  async create(input: CreateDriver) {
    const driver = await this.prisma.client.conductor.create({
      data: { ...input, vencimientoLicencia: new Date(`${input.vencimientoLicencia}T00:00:00.000Z`) },
    });
    return this.serialize(driver);
  }

  private serialize(driver: { id: bigint; [key: string]: unknown }) {
    return { ...driver, id: driver.id.toString() };
  }
}
