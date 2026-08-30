import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTripDto, UpdateTripDto } from './dto/trip.dto';

@Injectable()
export class OperationsService {
  private readonly logger = new Logger(OperationsService.name);

  constructor(private prisma: PrismaService) {}

  async findAll(estado?: string) {
    const where = estado ? { estado } : {};
    const viajes = await this.prisma.client.viaje.findMany({
      where,
      include: {
        vehiculo: { select: { id: true, placa: true, marca: true, modelo: true } },
        conductor: { select: { id: true, nombre: true, identificacion: true } },
      },
      orderBy: { creadoEn: 'desc' },
    });

    return viajes.map((v) => this.serialize(v));
  }

  async findOne(id: number) {
    const viaje = await this.prisma.client.viaje.findUnique({
      where: { id: BigInt(id) },
      include: {
        vehiculo: { select: { id: true, placa: true, marca: true, modelo: true, estado: true } },
        conductor: { select: { id: true, nombre: true, identificacion: true } },
      },
    });

    if (!viaje) {
      throw new NotFoundException(`Viaje ${id} no encontrado`);
    }

    return this.serialize(viaje);
  }

  async create(dto: CreateTripDto) {
    // Verificar que el vehículo existe y está disponible
    const vehiculo = await this.prisma.client.vehiculo.findUnique({
      where: { id: BigInt(dto.vehiculoId) },
    });

    if (!vehiculo) {
      throw new NotFoundException(`Vehículo ${dto.vehiculoId} no encontrado`);
    }

    if (vehiculo.estado !== 'DISPONIBLE') {
      throw new BadRequestException(`Vehículo ${vehiculo.placa} no está disponible (estado: ${vehiculo.estado})`);
    }

    // Verificar que no tenga viaje activo
    const viajeActivo = await this.prisma.client.viaje.findFirst({
      where: {
        vehiculoId: BigInt(dto.vehiculoId),
        estado: { in: ['PROGRAMADO', 'EN_CURSO'] },
      },
    });

    if (viajeActivo) {
      throw new BadRequestException(`Vehículo ${vehiculo.placa} ya tiene un viaje activo`);
    }

    // Verificar que el conductor existe
    const conductor = await this.prisma.client.conductor.findUnique({
      where: { id: BigInt(dto.conductorId) },
    });

    if (!conductor) {
      throw new NotFoundException(`Conductor ${dto.conductorId} no encontrado`);
    }

    const viaje = await this.prisma.client.viaje.create({
      data: {
        vehiculoId: BigInt(dto.vehiculoId),
        conductorId: BigInt(dto.conductorId),
        origen: dto.origen,
        destino: dto.destino,
        fechaInicio: dto.fechaInicio ? new Date(dto.fechaInicio) : new Date(),
        fechaFinPrevista: dto.fechaFinPrevista ? new Date(dto.fechaFinPrevista) : null,
        kmInicial: dto.kmInicial,
        fleteBruto: dto.fleteBruto,
        estado: 'PROGRAMADO',
      },
      include: {
        vehiculo: { select: { id: true, placa: true, marca: true, modelo: true } },
        conductor: { select: { id: true, nombre: true } },
      },
    });

    // Actualizar estado del vehículo
    await this.prisma.client.vehiculo.update({
      where: { id: BigInt(dto.vehiculoId) },
      data: { estado: 'EN_RUTA', conductorId: BigInt(dto.conductorId) },
    });

    this.logger.log(`Viaje creado: ${viaje.id} - ${dto.origen} → ${dto.destino}`);
    return this.serialize(viaje);
  }

  async update(id: number, dto: UpdateTripDto) {
    const viaje = await this.prisma.client.viaje.findUnique({
      where: { id: BigInt(id) },
    });

    if (!viaje) {
      throw new NotFoundException(`Viaje ${id} no encontrado`);
    }

    // Validar transiciones de estado
    if (dto.estado) {
      this.validateTransition(viaje.estado, dto.estado);
    }

    const updated = await this.prisma.client.viaje.update({
      where: { id: BigInt(id) },
      data: {
        estado: dto.estado,
        fechaFinReal: dto.fechaFinReal ? new Date(dto.fechaFinReal) : undefined,
        kmFinal: dto.kmFinal,
        fleteBruto: dto.fleteBruto,
      },
      include: {
        vehiculo: { select: { id: true, placa: true, marca: true, modelo: true } },
        conductor: { select: { id: true, nombre: true } },
      },
    });

    // Si se finaliza o cancela, liberar el vehículo
    if (dto.estado === 'FINALIZADO' || dto.estado === 'CANCELADO') {
      await this.prisma.client.vehiculo.update({
        where: { id: viaje.vehiculoId },
        data: { estado: 'DISPONIBLE' },
      });
    }

    this.logger.log(`Viaje ${id} actualizado: ${dto.estado || 'datos modificados'}`);
    return this.serialize(updated);
  }

  async startTrip(id: number) {
    return this.update(id, { estado: 'EN_CURSO' });
  }

  async finishTrip(id: number, kmFinal: number) {
    return this.update(id, {
      estado: 'FINALIZADO',
      fechaFinReal: new Date().toISOString(),
      kmFinal,
    });
  }

  async cancelTrip(id: number) {
    return this.update(id, { estado: 'CANCELADO' });
  }

  private validateTransition(current: string, next: string) {
    const validTransitions: Record<string, string[]> = {
      PROGRAMADO: ['EN_CURSO', 'CANCELADO'],
      EN_CURSO: ['FINALIZADO', 'CANCELADO'],
    };

    if (!validTransitions[current]?.includes(next)) {
      throw new BadRequestException(
        `Transición inválida: ${current} → ${next}`,
      );
    }
  }

  private serialize(viaje: any) {
    return {
      ...viaje,
      id: viaje.id.toString(),
      vehiculoId: viaje.vehiculoId.toString(),
      conductorId: viaje.conductorId.toString(),
      vehiculo: viaje.vehiculo
        ? { ...viaje.vehiculo, id: viaje.vehiculo.id.toString() }
        : undefined,
      conductor: viaje.conductor
        ? { ...viaje.conductor, id: viaje.conductor.id.toString() }
        : undefined,
      kmInicial: viaje.kmInicial?.toNumber?.() ?? viaje.kmInicial,
      kmFinal: viaje.kmFinal?.toNumber?.() ?? viaje.kmFinal,
      fleteBruto: viaje.fleteBruto?.toNumber?.() ?? viaje.fleteBruto,
    };
  }
}
