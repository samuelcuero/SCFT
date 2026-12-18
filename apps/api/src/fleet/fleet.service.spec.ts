import { Prisma } from '@prisma/client';
import { FleetService } from './fleet.service';
import type { PrismaService } from '../prisma/prisma.service';

describe('FleetService', () => {
  it('omits credencialHash when serializing associated devices in findAll and findOne', async () => {
    const vehicleRecord = {
      id: 1n,
      placa: 'ABC-123',
      marca: 'Toyota',
      modelo: 'Hilux',
      tipo: 'CAMIONETA',
      anio: 2024,
      odometroInicialKm: new Prisma.Decimal(0),
      odometroActualKm: new Prisma.Decimal(100),
      estado: 'DISPONIBLE',
      conductorId: null,
      activo: true,
      creadoEn: new Date('2026-09-01'),
      actualizadoEn: null,
      conductor: null,
      dispositivo: {
        id: 9n,
        tipoFuente: 'MOBILE_GPS',
        fabricante: 'SCTF',
        modelo: 'Mobile App',
        serie: 'MOBILE-001',
        credencialHash: 'secret-sha256-hash',
        activo: true,
        vehiculoId: 1n,
        conductorId: null,
        lastSeenAt: null,
        creadoEn: new Date('2026-09-01'),
      },
    };

    const prismaClient = {
      vehiculo: {
        findMany: jest.fn().mockResolvedValue([vehicleRecord]),
        findUnique: jest.fn().mockResolvedValue(vehicleRecord),
      },
    };

    const service = new FleetService({ client: prismaClient } as unknown as PrismaService);

    const list = await service.findAll();
    const detail = await service.findOne(1n);

    expect(list[0].dispositivo).toEqual({
      id: '9',
      serie: 'MOBILE-001',
      tipoFuente: 'MOBILE_GPS',
      fabricante: 'SCTF',
      modelo: 'Mobile App',
      activo: true,
      vehiculoId: '1',
      conductorId: null,
      lastSeenAt: null,
      creadoEn: vehicleRecord.dispositivo.creadoEn,
    });
    expect(list[0].dispositivo).not.toHaveProperty('credencialHash');
    expect(detail.dispositivo).not.toHaveProperty('credencialHash');
  });
});
