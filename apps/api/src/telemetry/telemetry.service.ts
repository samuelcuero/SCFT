import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TelemetryPositionDto } from './dto/telemetry.dto';

@Injectable()
export class TelemetryService {
  private readonly logger = new Logger(TelemetryService.name);

  constructor(private prismaService: PrismaService) {}

  async ingest(dto: TelemetryPositionDto) {
    const device = await this.prismaService.client.dispositivo.findUnique({
      where: { id: BigInt(dto.dispositivoId) },
    });

    if (!device) {
      throw new NotFoundException(`Dispositivo ${dto.dispositivoId} no encontrado`);
    }

    const vehiculoId = device.vehiculoId;
    const tDispositivoDate = new Date(dto.tDispositivo);

    // Idempotencia: si el mensaje ya existe, retornar éxito sin duplicar
    const existing = await this.prismaService.client.mensajeTelemetria.findFirst({
      where: {
        idMensaje: dto.idMensaje,
        tDispositivo: tDispositivoDate,
      },
    });

    if (existing) {
      this.logger.debug(`Mensaje duplicado ignorado: ${dto.idMensaje}`);
      return {
        status: 'DUPLICADO',
        idMensaje: dto.idMensaje,
      };
    }

    // Validar calidad del dato antes de persistir
    const resultado = this.evaluateQuality(dto);

    // Guardar mensaje crudo
    const mensaje = await this.prismaService.client.mensajeTelemetria.create({
      data: {
        idMensaje: dto.idMensaje,
        dispositivoId: BigInt(dto.dispositivoId),
        tDispositivo: tDispositivoDate,
        lat: dto.lat,
        lng: dto.lng,
        precisionM: dto.precisionM,
        nivelBateria: dto.nivelBateria,
        odometroReportadoKm: dto.odometroReportadoKm,
        payloadOriginal: (dto.payloadOriginal || {}) as any,
        resultado: resultado,
      },
    });

    // Solo persistir posición si es válida y hay vehículo asignado
    if (resultado === 'VALIDO' && vehiculoId) {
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

      // Actualizar lastSeenAt del dispositivo
      await this.prismaService.client.dispositivo.update({
        where: { id: BigInt(dto.dispositivoId) },
        data: { lastSeenAt: new Date() },
      });
    }

    return {
      status: resultado,
      idMensaje: mensaje.idMensaje,
    };
  }

  async ingestBatch(dtos: TelemetryPositionDto[]) {
    const results = await Promise.allSettled(
      dtos.map((dto) => this.ingest(dto)),
    );

    return {
      total: dtos.length,
      successful: results.filter((r) => r.status === 'fulfilled').length,
      failed: results.filter((r) => r.status === 'rejected').length,
      results: results.map((r, i) => ({
        idMensaje: dtos[i].idMensaje,
        status: r.status === 'fulfilled' ? r.value.status : 'ERROR',
        error: r.status === 'rejected' ? r.reason?.message : undefined,
      })),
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

  async getPositionHistory(vehiculoId: number, limit = 50, offset = 0) {
    const positions = await this.prismaService.client.posicion.findMany({
      where: { vehiculoId: BigInt(vehiculoId) },
      orderBy: { tDispositivo: 'desc' },
      take: limit,
      skip: offset,
    });

    return positions.map((pos) => ({
      vehiculoId: pos.vehiculoId.toString(),
      dispositivoId: pos.dispositivoId.toString(),
      lat: pos.lat,
      lng: pos.lng,
      precisionM: pos.precisionM.toNumber(),
      tDispositivo: pos.tDispositivo.toISOString(),
      velocidadKmh: pos.velocidadKmh ? pos.velocidadKmh.toNumber() : undefined,
      rumbo: pos.rumbo,
      nivelBateria: pos.nivelBateria,
    }));
  }

  private evaluateQuality(dto: TelemetryPositionDto): string {
    // Precisión GPS excesiva (> 50m por defecto)
    if (dto.precisionM > 50) {
      return 'INVALIDO';
    }

    // Velocidad irrazonable (> 160 km/h)
    if (dto.velocidadKmh !== undefined && dto.velocidadKmh > 160) {
      return 'INVALIDO';
    }

    // Coordenadas en (0,0) probablemente son errores
    if (dto.lat === 0 && dto.lng === 0) {
      return 'INVALIDO';
    }

    return 'VALIDO';
  }
}
