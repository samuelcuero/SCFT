import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { FinanceService } from './finance.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { LocalActorService } from '../actors/local-actor.service';

describe('FinanceService', () => {
  let service: FinanceService;
  let prismaClient: {
    viaje: { findUnique: jest.Mock; update: jest.Mock };
    categoriaGasto: { findUnique: jest.Mock };
    gasto: { create: jest.Mock };
    ingreso: { create: jest.Mock };
    cierreFinanciero: { findUnique: jest.Mock; upsert: jest.Mock };
    reaperturaAutorizada: { create: jest.Mock };
    $queryRaw: jest.Mock;
    $transaction: jest.Mock;
  };
  let localActor: { resolveId: jest.Mock };

  beforeEach(() => {
    prismaClient = {
      viaje: { findUnique: jest.fn(), update: jest.fn() },
      categoriaGasto: { findUnique: jest.fn() },
      gasto: { create: jest.fn() },
      ingreso: { create: jest.fn() },
      cierreFinanciero: { findUnique: jest.fn(), upsert: jest.fn() },
      reaperturaAutorizada: { create: jest.fn() },
      $queryRaw: jest.fn().mockResolvedValue([{ id: 10n }]),
      $transaction: jest.fn(async (fn: (tx: typeof prismaClient) => Promise<unknown>) => fn(prismaClient)),
    };
    localActor = { resolveId: jest.fn().mockResolvedValue(1n) };
    service = new FinanceService(
      { client: prismaClient } as unknown as PrismaService,
      localActor as unknown as LocalActorService,
    );
  });

  describe('getTripFinancials (Freight Policy Option A)', () => {
    it('computes totalIngresos as fleteBruto plus extra incomes', async () => {
      prismaClient.viaje.findUnique.mockResolvedValue({
        id: 10n,
        fleteBruto: new Prisma.Decimal(4_500_000),
        gastos: [
          {
            id: 1n,
            viajeId: 10n,
            categoriaId: 2n,
            valor: new Prisma.Decimal(500_000),
            fechaGasto: new Date('2026-09-01'),
            descripcion: 'ACPM',
            evidenciaUrl: null,
            evidenciaRef: null,
            estado: 'REGISTRADO',
          },
        ],
        ingresos: [
          {
            id: 3n,
            viajeId: 10n,
            concepto: 'Sobrecargo',
            valor: new Prisma.Decimal(200_000),
            fechaIngreso: new Date('2026-09-01'),
            estado: 'REGISTRADO',
            origenId: null,
            creadoPor: 1n,
            creadoEn: new Date('2026-09-01'),
          },
        ],
      });

      const result = await service.getTripFinancials(10n);

      expect(result.fleteBruto).toBe(4_500_000);
      expect(result.totalIngresos).toBe(4_700_000);
      expect(result.totalGastos).toBe(500_000);
      expect(result.margenNeto).toBe(4_200_000);
      expect(result.margenPct).toBeCloseTo((4_200_000 / 4_700_000) * 100, 4);
    });

    it('does not double-count fleteBruto when a FLETE income of the same value exists', async () => {
      prismaClient.viaje.findUnique.mockResolvedValue({
        id: 11n,
        fleteBruto: new Prisma.Decimal(4_500_000),
        gastos: [],
        ingresos: [
          {
            id: 4n,
            viajeId: 11n,
            concepto: 'Flete',
            valor: new Prisma.Decimal(4_500_000),
            fechaIngreso: new Date('2026-09-01'),
            estado: 'REGISTRADO',
            origenId: null,
            creadoPor: 1n,
            creadoEn: new Date('2026-09-01'),
          },
          {
            id: 5n,
            viajeId: 11n,
            concepto: 'Estadía',
            valor: new Prisma.Decimal(200_000),
            fechaIngreso: new Date('2026-09-01'),
            estado: 'REGISTRADO',
            origenId: null,
            creadoPor: 1n,
            creadoEn: new Date('2026-09-01'),
          },
        ],
      });

      const result = await service.getTripFinancials(11n);

      expect(result.totalIngresos).toBe(4_700_000);
      expect(result.margenNeto).toBe(4_700_000);
    });
  });

  describe('post-close blocking (409 Conflict)', () => {
    it('rejects createExpense with ConflictException when trip has active financial close', async () => {
      prismaClient.viaje.findUnique.mockResolvedValue({
        id: 10n,
        cierreFinanciero: new Date('2026-09-02'),
      });

      await expect(
        service.createExpense({
          viajeId: '10',
          categoriaId: '1',
          valor: 50_000,
          fechaGasto: '2026-09-02',
        }),
      ).rejects.toThrow(ConflictException);
      expect(prismaClient.gasto.create).not.toHaveBeenCalled();
    });

    it('rejects createIncome with ConflictException when trip has active financial close', async () => {
      prismaClient.viaje.findUnique.mockResolvedValue({
        id: 10n,
        cierreFinanciero: new Date('2026-09-02'),
      });

      await expect(
        service.createIncome({
          viajeId: '10',
          concepto: 'Sobrecargo',
          valor: 100_000,
        }),
      ).rejects.toThrow(ConflictException);
      expect(prismaClient.ingreso.create).not.toHaveBeenCalled();
    });
  });

  describe('closeTripFinancially & reopenTrip', () => {
    it('rejects closing a trip that is not FINALIZADO', async () => {
      prismaClient.viaje.findUnique.mockResolvedValue({
        id: 10n,
        estado: 'EN_CURSO',
        cierreFinanciero: null,
      });

      await expect(service.closeTripFinancially(10n, {})).rejects.toThrow(ConflictException);
    });

    it('upserts CierreFinanciero in a transaction so re-closing after reopen succeeds without P2002', async () => {
      prismaClient.viaje.findUnique.mockResolvedValue({
        id: 10n,
        estado: 'FINALIZADO',
        cierreFinanciero: null,
        kmInicial: new Prisma.Decimal(100),
        kmFinal: new Prisma.Decimal(250),
        fleteBruto: new Prisma.Decimal(1_000_000),
        gastos: [],
        ingresos: [],
      });
      prismaClient.cierreFinanciero.upsert.mockResolvedValue({
        id: 77n,
        viajeId: 10n,
        cerradoPor: 1n,
        cerradoEn: new Date('2026-09-05'),
        kmAlCierre: new Prisma.Decimal(250),
        indicadoresSnapshot: {},
        observaciones: 'Re-cierre',
      });
      prismaClient.viaje.update.mockResolvedValue({ id: 10n });

      const closed = await service.closeTripFinancially(10n, { observaciones: 'Re-cierre' });

      expect(prismaClient.$transaction).toHaveBeenCalledTimes(1);
      expect(prismaClient.cierreFinanciero.upsert).toHaveBeenCalledWith(
        expect.objectContaining({ where: { viajeId: 10n } }),
      );
      expect(prismaClient.viaje.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 10n } }),
      );
      expect(closed.viajeId).toBe('10');
    });

    it('creates ReaperturaAutorizada and clears viaje.cierreFinanciero on reopenTrip', async () => {
      prismaClient.viaje.findUnique.mockResolvedValue({ id: 10n, cierreFinanciero: new Date() });
      prismaClient.cierreFinanciero.findUnique.mockResolvedValue({ id: 77n, viajeId: 10n });
      prismaClient.reaperturaAutorizada.create.mockResolvedValue({
        id: 9n,
        cierreId: 77n,
        autorizadoPor: 1n,
        autorizadoEn: new Date(),
        motivo: 'Ajuste peaje',
        camposModificados: { reopened: true },
        recalculoDisparado: true,
      });

      const reopened = await service.reopenTrip(10n, 'Ajuste peaje');

      expect(prismaClient.$transaction).toHaveBeenCalledTimes(1);
      expect(prismaClient.viaje.update).toHaveBeenCalledWith({
        where: { id: 10n },
        data: { cierreFinanciero: null },
      });
      expect(reopened.cierreId).toBe('77');
    });

    it('rejects reopenTrip with empty motivo or missing cierre', async () => {
      await expect(service.reopenTrip(10n, '   ')).rejects.toThrow(BadRequestException);

      prismaClient.viaje.findUnique.mockResolvedValue({ id: 10n, cierreFinanciero: new Date() });
      prismaClient.cierreFinanciero.findUnique.mockResolvedValue(null);
      await expect(service.reopenTrip(10n, 'Motivo válido')).rejects.toThrow(NotFoundException);
    });
  });
});
