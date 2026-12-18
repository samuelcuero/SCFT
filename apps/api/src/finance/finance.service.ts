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
    const viajeId = BigInt(dto.viajeId);
    const gasto = await this.prisma.client.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<Array<{ id: bigint }>>(
        Prisma.sql`SELECT id FROM viajes WHERE id = ${viajeId} FOR UPDATE`,
      );
      if (!locked.length) throw new NotFoundException(`Viaje ${dto.viajeId} no encontrado`);
      const viaje = await tx.viaje.findUnique({
        where: { id: viajeId },
        select: { cierreFinanciero: true },
      });
      if (viaje?.cierreFinanciero) {
        throw new ConflictException(`Viaje ${dto.viajeId} tiene cierre financiero activo; requiere reapertura`);
      }
      const category = await tx.categoriaGasto.findUnique({
        where: { id: BigInt(dto.categoriaId) },
        select: { activo: true },
      });
      if (!category) throw new NotFoundException(`Categoría ${dto.categoriaId} no encontrada`);
      if (!category.activo) throw new ConflictException(`Categoría ${dto.categoriaId} está inactiva`);
      return tx.gasto.create({
        data: {
          viajeId,
          categoriaId: BigInt(dto.categoriaId),
          valor: dto.valor,
          fechaGasto: new Date(dto.fechaGasto),
          descripcion: dto.descripcion,
          evidenciaUrl: dto.evidenciaUrl,
        },
      });
    });
    this.logger.log(`Gasto registrado: ${gasto.id} - $${dto.valor} en viaje ${dto.viajeId}`);
    return mapExpense(gasto);
  }

  async createIncome(dto: CreateIncomeDto) {
    const viajeId = BigInt(dto.viajeId);
    const actorId = await this.localActor.resolveId();
    const ingreso = await this.prisma.client.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<Array<{ id: bigint }>>(
        Prisma.sql`SELECT id FROM viajes WHERE id = ${viajeId} FOR UPDATE`,
      );
      if (!locked.length) throw new NotFoundException(`Viaje ${dto.viajeId} no encontrado`);
      const viaje = await tx.viaje.findUnique({
        where: { id: viajeId },
        select: { cierreFinanciero: true },
      });
      if (viaje?.cierreFinanciero) {
        throw new ConflictException(`Viaje ${dto.viajeId} tiene cierre financiero activo; requiere reapertura`);
      }
      if (dto.concepto.trim().toUpperCase() === 'FLETE') {
        throw new BadRequestException(
          'El flete pactado ya se contabiliza desde el viaje. Registre aquí solo ingresos adicionales.',
        );
      }
      return tx.ingreso.create({
        data: { viajeId, concepto: dto.concepto, valor: dto.valor, creadoPor: actorId },
      });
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

    const registeredIncomes = viaje.ingresos.filter((i) => i.estado === 'REGISTRADO');
    const fleteBruto = viaje.fleteBruto ?? new Prisma.Decimal(0);
    const hasDuplicateFreightIncome =
      !fleteBruto.isZero() &&
      registeredIncomes.some(
        (i) => i.concepto.trim().toUpperCase() === 'FLETE' && i.valor.equals(fleteBruto),
      );
    const fleteBase = hasDuplicateFreightIncome ? new Prisma.Decimal(0) : fleteBruto;

    const totalGastos = viaje.gastos
      .filter((g) => g.estado === 'REGISTRADO')
      .reduce((sum, g) => sum.plus(g.valor), new Prisma.Decimal(0));

    const ingresosExtras = registeredIncomes.reduce(
      (sum, i) => sum.plus(i.valor),
      new Prisma.Decimal(0),
    );
    const totalIngresos = fleteBase.plus(ingresosExtras);

    const margenNeto = totalIngresos.minus(totalGastos);
    const margenPct = totalIngresos.isZero()
      ? new Prisma.Decimal(0)
      : margenNeto.dividedBy(totalIngresos).times(100);

    return {
      viajeId: viajeId.toString(),
      fleteBruto: fleteBruto.toNumber(),
      totalGastos: totalGastos.toNumber(),
      totalIngresos: totalIngresos.toNumber(),
      margenNeto: margenNeto.toNumber(),
      margenPct: margenPct.toNumber(),
      gastos: viaje.gastos.map(mapExpense),
      ingresos: viaje.ingresos.map(mapIncome),
    };
  }

  async closeTripFinancially(viajeId: bigint, dto: CloseTripFinanciallyDto) {
    const actorId = await this.localActor.resolveId();
    const closedAt = new Date();
    const cierre = await this.prisma.client.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<Array<{ id: bigint }>>(
        Prisma.sql`SELECT id FROM viajes WHERE id = ${viajeId} FOR UPDATE`,
      );
      if (!locked.length) throw new NotFoundException(`Viaje ${viajeId} no encontrado`);
      const viaje = await tx.viaje.findUnique({
        where: { id: viajeId },
        include: { gastos: true, ingresos: true },
      });
      if (!viaje) throw new NotFoundException(`Viaje ${viajeId} no encontrado`);
      if (viaje.cierreFinanciero) throw new ConflictException(`Viaje ${viajeId} ya tiene cierre financiero activo`);
      if (viaje.estado !== 'FINALIZADO') {
        throw new ConflictException(`Viaje ${viajeId} debe estar FINALIZADO para cerrar financieramente`);
      }
      const kmAlCierre = viaje.kmFinal ?? viaje.kmInicial;
      if (kmAlCierre === null) throw new BadRequestException(`Viaje ${viajeId} no tiene kilometraje para el cierre`);

      const registeredIncomes = viaje.ingresos.filter((income) => income.estado === 'REGISTRADO');
      const fleteBruto = viaje.fleteBruto ?? new Prisma.Decimal(0);
      const hasLegacyDuplicateFreight = !fleteBruto.isZero() && registeredIncomes.some(
        (income) => income.concepto.trim().toUpperCase() === 'FLETE' && income.valor.equals(fleteBruto),
      );
      const fleteBase = hasLegacyDuplicateFreight ? new Prisma.Decimal(0) : fleteBruto;
      const totalGastos = viaje.gastos
        .filter((expense) => expense.estado === 'REGISTRADO')
        .reduce((sum, expense) => sum.plus(expense.valor), new Prisma.Decimal(0));
      const ingresosExtras = registeredIncomes.reduce(
        (sum, income) => sum.plus(income.valor),
        new Prisma.Decimal(0),
      );
      const totalIngresos = fleteBase.plus(ingresosExtras);
      const margenNeto = totalIngresos.minus(totalGastos);
      const margenPct = totalIngresos.isZero()
        ? new Prisma.Decimal(0)
        : margenNeto.dividedBy(totalIngresos).times(100);
      const snapshot: Prisma.InputJsonObject = {
        viajeId: viajeId.toString(),
        fleteBruto: fleteBruto.toNumber(),
        totalGastos: totalGastos.toNumber(),
        totalIngresos: totalIngresos.toNumber(),
        margenNeto: margenNeto.toNumber(),
        margenPct: margenPct.toNumber(),
      };
      const saved = await tx.cierreFinanciero.upsert({
        where: { viajeId },
        create: {
          viajeId,
          cerradoPor: actorId,
          cerradoEn: closedAt,
          kmAlCierre,
          indicadoresSnapshot: snapshot,
          observaciones: dto.observaciones,
        },
        update: {
          cerradoPor: actorId,
          cerradoEn: closedAt,
          kmAlCierre,
          indicadoresSnapshot: snapshot,
          observaciones: dto.observaciones,
        },
      });
      await tx.viaje.update({
        where: { id: viajeId },
        data: { cierreFinanciero: closedAt },
      });
      return saved;
    });
    this.logger.log(`Cierre financiero registrado: viaje ${viajeId}`);
    return mapFinancialClose(cierre);
  }

  async reopenTrip(viajeId: bigint, motivo: string) {
    if (!motivo || !motivo.trim()) {
      throw new BadRequestException('El motivo de reapertura es obligatorio');
    }
    const actorId = await this.localActor.resolveId();
    const reapertura = await this.prisma.client.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<Array<{ id: bigint }>>(
        Prisma.sql`SELECT id FROM viajes WHERE id = ${viajeId} FOR UPDATE`,
      );
      if (!locked.length) throw new NotFoundException(`Viaje ${viajeId} no encontrado`);
      const viaje = await tx.viaje.findUnique({
        where: { id: viajeId },
        select: { cierreFinanciero: true },
      });
      if (!viaje?.cierreFinanciero) {
        throw new ConflictException(`El viaje ${viajeId} no tiene un cierre activo`);
      }
      const cierre = await tx.cierreFinanciero.findUnique({ where: { viajeId } });
      if (!cierre) throw new NotFoundException(`No existe cierre financiero para el viaje ${viajeId}`);
      const created = await tx.reaperturaAutorizada.create({
        data: {
          cierreId: cierre.id,
          autorizadoPor: actorId,
          motivo: motivo.trim(),
          camposModificados: { reopened: true },
        },
      });
      await tx.viaje.update({ where: { id: viajeId }, data: { cierreFinanciero: null } });
      return created;
    });
    this.logger.log(`Reapertura financiera: viaje ${viajeId}`);
    return mapAuthorizedReopening(reapertura);
  }
}
