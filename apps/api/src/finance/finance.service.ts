import { Injectable, NotFoundException, BadRequestException, ConflictException, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateExpenseDto, CreateIncomeDto, CloseTripFinanciallyDto } from './dto/finance.dto';
import { mapAuthorizedReopening, mapExpense, mapExpenseCategory, mapFinancialClose, mapIncome } from './finance.mapper';
import { LocalActorService } from '../actors/local-actor.service';

@Injectable()
export class FinanceService {
  private readonly logger = new Logger(FinanceService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly localActor: LocalActorService,
  ) {}

  async getCategories() {
    const categories = await this.prisma.client.categoriaGasto.findMany({
      where: { activo: true },
      orderBy: { nombre: 'asc' },
    });
    return categories.map(mapExpenseCategory);
  }

  async createExpense(dto: CreateExpenseDto) {
    const viaje = await this.prisma.client.viaje.findUnique({
      where: { id: BigInt(dto.viajeId) },
    });

    if (!viaje) {
      throw new NotFoundException(`Viaje ${dto.viajeId} no encontrado`);
    }
    const category = await this.prisma.client.categoriaGasto.findUnique({
      where: { id: BigInt(dto.categoriaId) },
      select: { activo: true },
    });
    if (!category) throw new NotFoundException(`Categoría ${dto.categoriaId} no encontrada`);
    if (!category.activo) throw new ConflictException(`Categoría ${dto.categoriaId} está inactiva`);

    const gasto = await this.prisma.client.gasto.create({
      data: {
        viajeId: BigInt(dto.viajeId),
        categoriaId: BigInt(dto.categoriaId),
        valor: dto.valor,
        fechaGasto: new Date(dto.fechaGasto),
        descripcion: dto.descripcion,
        evidenciaUrl: dto.evidenciaUrl,
      },
    });

    this.logger.log(`Gasto registrado: ${gasto.id} - $${dto.valor} en viaje ${dto.viajeId}`);
    return mapExpense(gasto);
  }

  async createIncome(dto: CreateIncomeDto) {
    const viaje = await this.prisma.client.viaje.findUnique({
      where: { id: BigInt(dto.viajeId) },
    });

    if (!viaje) {
      throw new NotFoundException(`Viaje ${dto.viajeId} no encontrado`);
    }

    const ingreso = await this.prisma.client.ingreso.create({
      data: {
        viajeId: BigInt(dto.viajeId),
        concepto: dto.concepto,
        valor: dto.valor,
        creadoPor: await this.localActor.resolveId(),
      },
    });

    this.logger.log(`Ingreso registrado: ${ingreso.id} - $${dto.valor} en viaje ${dto.viajeId}`);
    return mapIncome(ingreso);
  }

  async getTripFinancials(viajeId: bigint) {
    const viaje = await this.prisma.client.viaje.findUnique({
      where: { id: viajeId },
      include: {
        gastos: true,
        ingresos: true,
      },
    });

    if (!viaje) {
      throw new NotFoundException(`Viaje ${viajeId} no encontrado`);
    }

    const totalGastos = viaje.gastos
      .filter((g) => g.estado === 'REGISTRADO')
      .reduce((sum, g) => sum.plus(g.valor), new Prisma.Decimal(0));

    const totalIngresos = viaje.ingresos
      .filter((i) => i.estado === 'REGISTRADO')
      .reduce((sum, i) => sum.plus(i.valor), new Prisma.Decimal(0));

    const margenNeto = totalIngresos.minus(totalGastos);
    const margenPct = totalIngresos.isZero()
      ? new Prisma.Decimal(0)
      : margenNeto.dividedBy(totalIngresos).times(100);

    return {
      viajeId: viajeId.toString(),
      totalGastos: totalGastos.toNumber(),
      totalIngresos: totalIngresos.toNumber(),
      margenNeto: margenNeto.toNumber(),
      margenPct: margenPct.toNumber(),
      gastos: viaje.gastos.map(mapExpense),
      ingresos: viaje.ingresos.map(mapIncome),
    };
  }

  async closeTripFinancially(viajeId: bigint, dto: CloseTripFinanciallyDto) {
    const viaje = await this.prisma.client.viaje.findUnique({
      where: { id: viajeId },
    });

    if (!viaje) {
      throw new NotFoundException(`Viaje ${viajeId} no encontrado`);
    }

    if (viaje.cierreFinanciero) {
      throw new BadRequestException(`Viaje ${viajeId} ya tiene cierre financiero`);
    }

    if (viaje.estado !== 'FINALIZADO') {
      throw new BadRequestException(`Viaje ${viajeId} debe estar FINALIZADO para cerrar financieramente`);
    }

    const financials = await this.getTripFinancials(viajeId);
    const kmAlCierre = viaje.kmFinal ?? viaje.kmInicial;
    if (kmAlCierre === null) {
      throw new BadRequestException(`Viaje ${viajeId} no tiene kilometraje para el cierre`);
    }

    const snapshot: Prisma.InputJsonObject = {
      viajeId: financials.viajeId,
      totalGastos: financials.totalGastos,
      totalIngresos: financials.totalIngresos,
      margenNeto: financials.margenNeto,
      margenPct: financials.margenPct,
    };
    const cierre = await this.prisma.client.cierreFinanciero.create({
      data: {
        viajeId,
        cerradoPor: await this.localActor.resolveId(),
        kmAlCierre,
        indicadoresSnapshot: snapshot,
        observaciones: dto.observaciones,
      },
    });

    await this.prisma.client.viaje.update({
      where: { id: viajeId },
      data: { cierreFinanciero: new Date() },
    });

    this.logger.log(`Cierre financiero registrado: viaje ${viajeId}`);
    return mapFinancialClose(cierre);
  }

  async reopenTrip(viajeId: bigint, motivo: string) {
    const cierre = await this.prisma.client.cierreFinanciero.findUnique({
      where: { viajeId },
    });

    if (!cierre) {
      throw new NotFoundException(`No existe cierre financiero para el viaje ${viajeId}`);
    }

    const reapertura = await this.prisma.client.reaperturaAutorizada.create({
      data: {
        cierreId: cierre.id,
        autorizadoPor: await this.localActor.resolveId(),
        motivo,
        camposModificados: { reopened: true },
      },
    });

    await this.prisma.client.viaje.update({
      where: { id: viajeId },
      data: { cierreFinanciero: null },
    });

    this.logger.log(`Reapertura financiera: viaje ${viajeId}`);
    return mapAuthorizedReopening(reapertura);
  }
}
