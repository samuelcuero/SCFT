import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { OperationsService } from './operations.service';
import type { PrismaService } from '../prisma/prisma.service';

describe('OperationsService.finishTrip', () => {
  let service: OperationsService;
  let prismaClient: {
    viaje: { findUnique: jest.Mock; update: jest.Mock };
    vehiculo: { findUnique: jest.Mock; update: jest.Mock };
    kilometrajeFuente: { upsert: jest.Mock };
    $transaction: jest.Mock;
  };

  beforeEach(() => {
    prismaClient = {
      viaje: { findUnique: jest.fn(), update: jest.fn() },
      vehiculo: { findUnique: jest.fn(), update: jest.fn() },
      kilometrajeFuente: { upsert: jest.fn() },
      $transaction: jest.fn(async (fn: (tx: typeof prismaClient) => Promise<unknown>) => fn(prismaClient)),
    };
    service = new OperationsService({ client: prismaClient } as unknown as PrismaService);
  });

  it('rejects when trip is not found or not EN_CURSO', async () => {
    prismaClient.viaje.findUnique.mockResolvedValueOnce(null);
    await expect(service.finishTrip(1n, 150)).rejects.toThrow(NotFoundException);

    prismaClient.viaje.findUnique.mockResolvedValueOnce({ id: 1n, estado: 'PROGRAMADO' });
    await expect(service.finishTrip(1n, 150)).rejects.toThrow(ConflictException);
  });

  it('rejects when kmFinal is less than kmInicial or current vehicle odometer', async () => {
    prismaClient.viaje.findUnique.mockResolvedValueOnce({
      id: 1n,
      vehiculoId: 2n,
      estado: 'EN_CURSO',
      kmInicial: new Prisma.Decimal(100),
    });
    await expect(service.finishTrip(1n, 90)).rejects.toThrow(ConflictException);

    prismaClient.viaje.findUnique.mockResolvedValueOnce({
      id: 1n,
      vehiculoId: 2n,
      estado: 'EN_CURSO',
      kmInicial: new Prisma.Decimal(100),
    });
    prismaClient.vehiculo.findUnique.mockResolvedValueOnce({
      id: 2n,
      odometroActualKm: new Prisma.Decimal(160),
    });
    await expect(service.finishTrip(1n, 150)).rejects.toThrow(ConflictException);
  });

  it('updates trip, vehicle odometer, and records ODOMETRO source in kilometraje_fuentes', async () => {
    prismaClient.viaje.findUnique
      .mockResolvedValueOnce({
        id: 1n,
        vehiculoId: 2n,
        conductorId: 3n,
        estado: 'EN_CURSO',
        kmInicial: new Prisma.Decimal(100),
      })
      .mockResolvedValueOnce({
        id: 1n,
        vehiculoId: 2n,
        conductorId: 3n,
        estado: 'FINALIZADO',
        kmInicial: new Prisma.Decimal(100),
        kmFinal: new Prisma.Decimal(185.5),
        fleteBruto: new Prisma.Decimal(500_000),
        vehiculo: { id: 2n, placa: 'ABC-123', marca: 'Toyota', modelo: 'Hilux', estado: 'DISPONIBLE' },
        conductor: { id: 3n, nombre: 'Juan', identificacion: 'DOC-1' },
      });
    prismaClient.vehiculo.findUnique.mockResolvedValueOnce({
      id: 2n,
      odometroActualKm: new Prisma.Decimal(120),
    });

    const result = await service.finishTrip(1n, 185.5);

    expect(prismaClient.viaje.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 1n },
        data: expect.objectContaining({ estado: 'FINALIZADO', kmFinal: 185.5 }),
      }),
    );
    expect(prismaClient.vehiculo.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 2n },
        data: expect.objectContaining({ estado: 'DISPONIBLE', odometroActualKm: 185.5 }),
      }),
    );
    expect(prismaClient.kilometrajeFuente.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          vehiculoId: 2n,
          fuente: 'ODOMETRO',
          valorKm: 185.5,
          prioridad: 10,
        }),
      }),
    );
    expect(result.estado).toBe('FINALIZADO');
    expect(result.kmFinal).toBe(185.5);
  });
});
