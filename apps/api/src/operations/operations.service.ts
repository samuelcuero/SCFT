import { Injectable, NotFoundException, ConflictException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTripDto } from './dto/trip.dto';
import { Prisma } from '@prisma/client';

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

  async findOne(id: bigint) {
    const viaje = await this.prisma.client.viaje.findUnique({
      where: { id },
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
      throw new ConflictException(`Vehículo ${vehiculo.placa} no está disponible (estado: ${vehiculo.estado})`);
    }

    // Verificar que no tenga viaje activo
    const viajeActivo = await this.prisma.client.viaje.findFirst({
      where: {
        vehiculoId: BigInt(dto.vehiculoId),
        estado: { in: ['PROGRAMADO', 'EN_CURSO'] },
      },
    });

    if (viajeActivo) {
      throw new ConflictException(`Vehículo ${vehiculo.placa} ya tiene un viaje activo`);
    }

    // Verificar que el conductor existe
    const conductor = await this.prisma.client.conductor.findUnique({
      where: { id: BigInt(dto.conductorId) },
    });

    if (!conductor?.activo) {
      throw new NotFoundException(`Conductor ${dto.conductorId} no encontrado`);
    }

    let viaje;
    try {
      viaje = await this.prisma.client.viaje.create({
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
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('El vehículo o conductor ya tiene un viaje activo');
      }
      throw error;
    }

    this.logger.log(`Viaje creado: ${viaje.id} - ${dto.origen} → ${dto.destino}`);
    return this.serialize(viaje);
  }

  async startTrip(id: bigint) {
    await this.prisma.client.$transaction(async (tx) => {
      const viaje = await tx.viaje.findUnique({ where: { id } });
      if (!viaje) throw new NotFoundException(`Viaje ${id} no encontrado`);
      if (viaje.estado !== 'PROGRAMADO') throw new ConflictException(`El viaje está ${viaje.estado}`);
      const vehicleUpdate = await tx.vehiculo.updateMany({
        where: { id: viaje.vehiculoId, estado: 'DISPONIBLE' },
        data: { estado: 'EN_RUTA', conductorId: viaje.conductorId },
      });
      if (vehicleUpdate.count !== 1) throw new ConflictException('El vehículo ya no está disponible');
      await tx.viaje.update({ where: { id }, data: { estado: 'EN_CURSO' } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return this.findOne(id);
  }

  async finishTrip(id: bigint, kmFinal: number) {
    await this.prisma.client.$transaction(async (tx) => {
      const viaje = await tx.viaje.findUnique({ where: { id } });
      if (!viaje) throw new NotFoundException(`Viaje ${id} no encontrado`);
      if (viaje.estado !== 'EN_CURSO') throw new ConflictException(`El viaje está ${viaje.estado}`);
      if (viaje.kmInicial === null) throw new ConflictException('El viaje no tiene kilometraje inicial');
      if (kmFinal < Number(viaje.kmInicial)) throw new ConflictException('kmFinal no puede ser menor que kmInicial');

      const vehiculo = await tx.vehiculo.findUnique({ where: { id: viaje.vehiculoId } });
      if (!vehiculo) throw new NotFoundException(`Vehículo ${viaje.vehiculoId} no encontrado`);

      const currentOdometer = Number(vehiculo.odometroActualKm);
      if (kmFinal < currentOdometer) {
        throw new ConflictException('kmFinal no puede ser menor que el odómetro actual del vehículo');
      }

      const finishedAt = new Date();
      await tx.viaje.update({ where: { id }, data: { estado: 'FINALIZADO', fechaFinReal: finishedAt, kmFinal } });
      await tx.vehiculo.update({
        where: { id: viaje.vehiculoId },
        data: {
          estado: 'DISPONIBLE',
          ...(kmFinal > currentOdometer ? { odometroActualKm: kmFinal, actualizadoEn: finishedAt } : {}),
        },
      });
      await tx.kilometrajeFuente.upsert({
        where: {
          vehiculoId_fuente_timestampFuente: {
            vehiculoId: viaje.vehiculoId,
            fuente: 'ODOMETRO',
            timestampFuente: finishedAt,
          },
        },
        update: { valorKm: kmFinal, prioridad: 10 },
        create: {
          vehiculoId: viaje.vehiculoId,
          fuente: 'ODOMETRO',
          valorKm: kmFinal,
          timestampFuente: finishedAt,
          prioridad: 10,
        },
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return this.findOne(id);
  }

  async cancelTrip(id: bigint) {
    await this.prisma.client.$transaction(async (tx) => {
      const viaje = await tx.viaje.findUnique({ where: { id } });
      if (!viaje) throw new NotFoundException(`Viaje ${id} no encontrado`);
      if (!['PROGRAMADO', 'EN_CURSO'].includes(viaje.estado)) throw new ConflictException(`El viaje está ${viaje.estado}`);
      await tx.viaje.update({ where: { id }, data: { estado: 'CANCELADO' } });
      if (viaje.estado === 'EN_CURSO') {
        await tx.vehiculo.update({ where: { id: viaje.vehiculoId }, data: { estado: 'DISPONIBLE' } });
      }
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return this.findOne(id);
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
