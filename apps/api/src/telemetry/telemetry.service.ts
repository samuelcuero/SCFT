import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TelemetryMessageDto } from '@sctf/shared-types';

@Injectable()
export class TelemetryService {
  constructor(private prismaService: PrismaService) {}

  async ingest(dto: TelemetryMessageDto) {
    // 1. Find device to get associated vehicleId
    const device = await this.prismaService.client.dispositivo.findUnique({
      where: { id: BigInt(dto.dispositivoId) },
    });

    if (!device) {
      throw new NotFoundException(`Dispositivo ${dto.dispositivoId} no encontrado`);
    }

    const vehiculoId = device.vehiculoId;

    // 2. Save message
    const tDispositivoDate = new Date(dto.tDispositivo);
    const mensaje = await this.prismaService.client.mensajeTelemetria.create({
      data: {
        idMensaje: dto.idMensaje,
        dispositivoId: BigInt(dto.dispositivoId),
        tDispositivo: tDispositivoDate,
        lat: dto.lat,
        lng: dto.lng,
        precisionM: dto.precisionM,
        nivelBateria: dto.nivelBateria,
        payloadOriginal: dto.payloadOriginal || {},
        resultado: 'VALIDO',
      },
    });

    // 3. Upsert / Insert into posiciones (if vehicle is assigned)
    if (vehiculoId) {
      await this.prismaService.client.posicion.upsert({
        where: {
          dispositivoId_tDispositivo: {
            dispositivoId: BigInt(dto.dispositivoId),
            tDispositivo: tDispositivoDate,
          },
        },
        update: {
          lat: dto.lat,
          lng: dto.lng,
          precisionM: dto.precisionM,
          velocidadKmh: dto.velocidadKmh,
          rumbo: dto.rumbo,
          altitudM: dto.altitudM,
          movimiento: dto.movimiento,
          nivelBateria: dto.nivelBateria,
        },
        create: {
          dispositivoId: BigInt(dto.dispositivoId),
          vehiculoId: vehiculoId,
          tDispositivo: tDispositivoDate,
          lat: dto.lat,
          lng: dto.lng,
          precisionM: dto.precisionM,
          velocidadKmh: dto.velocidadKmh,
          rumbo: dto.rumbo,
          altitudM: dto.altitudM,
          movimiento: dto.movimiento,
          nivelBateria: dto.nivelBateria,
        },
      });

      // Update device lastSeenAt
      await this.prismaService.client.dispositivo.update({
        where: { id: BigInt(dto.dispositivoId) },
        data: { lastSeenAt: new Date() },
      });
    }

    return {
      status: 'SUCCESS',
      idMensaje: mensaje.idMensaje,
    };
  }

  async getLatestPosition(vehiculoId: number) {
    const pos = await this.prismaService.client.posicion.findFirst({
      where: { vehiculoId: BigInt(vehiculoId) },
      orderBy: { tDispositivo: 'desc' },
    });

    if (!pos) {
      throw new NotFoundException(`No hay posiciones registradas para el vehículo ${vehiculoId}`);
    }

    return {
      vehiculoId: pos.vehiculoId.toString(),
      dispositivoId: pos.dispositivoId.toString(),
      lat: pos.lat,
      lng: pos.lng,
      precisionM: pos.precisionM.toNumber(),
      tDispositivo: pos.tDispositivo.toISOString(),
      velocidadKmh: pos.velocidadKmh ? pos.velocidadKmh.toNumber() : undefined,
      rumbo: pos.rumbo,
      nivelBateria: pos.nivelBateria,
    };
  }
}
