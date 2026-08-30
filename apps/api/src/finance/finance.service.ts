import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateExpenseDto, CreateIncomeDto, CloseTripFinanciallyDto } from './dto/finance.dto';

@Injectable()
export class FinanceService {
  private readonly logger = new Logger(FinanceService.name);

  constructor(private prisma: PrismaService) {}

  async getCategories() {
    return this.prisma.client.categoriaGasto.findMany({
      where: { activo: true },
      orderBy: { nombre: 'asc' },
    });
  }

  async createExpense(dto: CreateExpenseDto, creadoPor: number) {
    const viaje = await this.prisma.client.viaje.findUnique({
      where: { id: BigInt(dto.viajeId) },
    });

    if (!viaje) {
      throw new NotFoundException(`Viaje ${dto.viajeId} no encontrado`);
    }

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
    return this.serialize(gasto);
  }

  async createIncome(dto: CreateIncomeDto, creadoPor: number) {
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
        creadoPor: BigInt(creadoPor),
      },
    });

    this.logger.log(`Ingreso registrado: ${ingreso.id} - $${dto.valor} en viaje ${dto.viajeId}`);
    return this.serialize(ingreso);
  }

  async getTripFinancials(viajeId: number) {
    const viaje = await this.prisma.client.viaje.findUnique({
      where: { id: BigInt(viajeId) },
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
      .reduce((sum, g) => sum + Number(g.valor), 0);

    const totalIngresos = viaje.ingresos
      .filter((i) => i.estado === 'REGISTRADO')
      .reduce((sum, i) => sum + Number(i.valor), 0);

    return {
      viajeId: viajeId.toString(),
      totalGastos,
      totalIngresos,
      margenNeto: totalIngresos - totalGastos,
      margenPct: totalIngresos > 0 ? ((totalIngresos - totalGastos) / totalIngresos) * 100 : 0,
      gastos: viaje.gastos.map((g) => this.serialize(g)),
      ingresos: viaje.ingresos.map((i) => this.serialize(i)),
    };
  }

  async closeTripFinancially(viajeId: number, dto: CloseTripFinanciallyDto, cerradoPor: number) {
    const viaje = await this.prisma.client.viaje.findUnique({
      where: { id: BigInt(viajeId) },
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

    const cierre = await this.prisma.client.cierreFinanciero.create({
      data: {
        viajeId: BigInt(viajeId),
        cerradoPor: BigInt(cerradoPor),
        kmAlCierre: viaje.kmFinal || viaje.kmInicial,
        indicadoresSnapshot: financials as any,
        observaciones: dto.observaciones,
      },
    });

    await this.prisma.client.viaje.update({
      where: { id: BigInt(viajeId) },
      data: { cierreFinanciero: new Date() },
    });

    this.logger.log(`Cierre financiero registrado: viaje ${viajeId}`);
    return {
      ...cierre,
      id: cierre.id.toString(),
      viajeId: cierre.viajeId.toString(),
      cerradoPor: cierre.cerradoPor.toString(),
    };
  }

  async reopenTrip(viajeId: number, motivo: string, autorizadoPor: number) {
    const cierre = await this.prisma.client.cierreFinanciero.findUnique({
      where: { viajeId: BigInt(viajeId) },
    });

    if (!cierre) {
      throw new NotFoundException(`No existe cierre financiero para el viaje ${viajeId}`);
    }

    const reapertura = await this.prisma.client.reaperturaAutorizada.create({
      data: {
        cierreId: cierre.id,
        autorizadoPor: BigInt(autorizadoPor),
        motivo,
        camposModificados: { reopened: true },
      },
    });

    await this.prisma.client.viaje.update({
      where: { id: BigInt(viajeId) },
      data: { cierreFinanciero: null },
    });

    this.logger.log(`Reapertura financiera: viaje ${viajeId}`);
    return {
      ...reapertura,
      id: reapertura.id.toString(),
      cierreId: reapertura.cierreId.toString(),
      autorizadoPor: reapertura.autorizadoPor.toString(),
    };
  }

  private serialize(item: any) {
    const result = { ...item };
    for (const key of Object.keys(result)) {
      if (typeof result[key] === 'bigint') {
        result[key] = result[key].toString();
      }
      if (result[key]?.toNumber) {
        result[key] = result[key].toNumber();
      }
    }
    return result;
  }
}
