import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMaintenancePlanDto, RegisterMaintenanceDto } from './dto/maintenance.dto';
import { mapAlert, mapMaintenance, mapMaintenancePlan } from './maintenance.mapper';

@Injectable()
export class MaintenanceService {
  private readonly logger = new Logger(MaintenanceService.name);

  constructor(private prisma: PrismaService) {}

  async getPlans(vehiculoId?: bigint) {
    const where = vehiculoId ? { vehiculoId, activo: true } : { activo: true };
    const plans = await this.prisma.client.planMantenimiento.findMany({
      where,
      include: {
        vehiculo: { select: { id: true, placa: true, marca: true, modelo: true } },
      },
      orderBy: { vehiculoId: 'asc' },
    });

    return plans.map(mapMaintenancePlan);
  }

  async createPlan(dto: CreateMaintenancePlanDto) {
    const vehiculo = await this.prisma.client.vehiculo.findUnique({
      where: { id: BigInt(dto.vehiculoId) },
    });

    if (!vehiculo) {
      throw new NotFoundException(`Vehículo ${dto.vehiculoId} no encontrado`);
    }

    const plan = await this.prisma.client.planMantenimiento.create({
      data: {
        vehiculoId: BigInt(dto.vehiculoId),
        nombreTarea: dto.nombreTarea,
        intervaloKm: dto.intervaloKm,
        intervaloDias: dto.intervaloDias,
        umbralAlertaPct: dto.umbralAlertaPct,
      },
      include: {
        vehiculo: { select: { id: true, placa: true } },
      },
    });

    this.logger.log(`Plan de mantenimiento creado: ${plan.id} - ${dto.nombreTarea}`);
    return mapMaintenancePlan(plan);
  }

  async registerMaintenance(dto: RegisterMaintenanceDto, registradoPor: bigint) {
    const plan = await this.prisma.client.planMantenimiento.findUnique({
      where: { id: BigInt(dto.planId) },
    });

    if (!plan) {
      throw new NotFoundException(`Plan ${dto.planId} no encontrado`);
    }

    const mantenimiento = await this.prisma.client.mantenimiento.create({
      data: {
        planId: BigInt(dto.planId),
        vehiculoId: BigInt(dto.vehiculoId),
        kmAlMomento: dto.kmAlMomento,
        tipo: dto.tipo,
        observaciones: dto.observaciones,
        registradoPor,
      },
    });

    this.logger.log(`Mantenimiento registrado: ${mantenimiento.id} para plan ${dto.planId}`);
    return mapMaintenance(mantenimiento);
  }

  async getMaintenanceHistory(vehiculoId: bigint, limitValue?: string) {
    const limit = limitValue && /^\d+$/.test(limitValue) ? Math.min(Math.max(Number(limitValue), 1), 100) : 20;
    const mantenimientos = await this.prisma.client.mantenimiento.findMany({
      where: { vehiculoId },
      include: {
        plan: { select: { id: true, nombreTarea: true } },
      },
      orderBy: { realizadoEn: 'desc' },
      take: limit,
    });

    return mantenimientos.map(mapMaintenance);
  }

  async getAlerts(estado?: string) {
    const where = estado ? { estado } : {};
    const alertas = await this.prisma.client.alerta.findMany({
      where,
      orderBy: { generadaEn: 'desc' },
      take: 50,
    });

    return alertas.map(mapAlert);
  }

  async attendAlert(alertId: bigint, userId: bigint) {
    const alerta = await this.prisma.client.alerta.findUnique({
      where: { id: alertId },
    });

    if (!alerta) {
      throw new NotFoundException(`Alerta ${alertId} no encontrada`);
    }

    if (alerta.estado !== 'PENDIENTE') {
      return mapAlert(alerta);
    }

    const updated = await this.prisma.client.alerta.update({
      where: { id: alertId },
      data: {
        estado: 'ATENDIDA',
        atendidaEn: new Date(),
        atendidaPor: userId,
      },
    });
    return mapAlert(updated);
  }
}
