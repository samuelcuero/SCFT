import { Injectable, NotFoundException, Logger, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { TelemetryPositionDto } from './dto/telemetry.dto';
import { evaluateTelemetryQuality, haversineMeters } from './telemetry-quality';

@Injectable()
export class TelemetryService {
  private readonly logger = new Logger(TelemetryService.name);

  constructor(private prismaService: PrismaService) {}

  async ingest(deviceKey: string | undefined, dto: TelemetryPositionDto) {
    const device = await this.authenticateDevice(deviceKey);
    const dispositivoId = device.id;
    const receivedAt = new Date();
    const tDispositivoDate = new Date(dto.tDispositivo);
    const resultado = evaluateTelemetryQuality(dto);

    try {
      const duplicate = await this.prismaService.client.$transaction(async (tx) => {
        const keys = await tx.$queryRaw<Array<{ id_mensaje: string }>>(Prisma.sql`
          INSERT INTO claves_ingesta_telemetria (id_mensaje, dispositivo_id)
          VALUES (${dto.idMensaje}, ${dispositivoId})
          ON CONFLICT (id_mensaje) DO NOTHING
          RETURNING id_mensaje
        `);
        if (keys.length === 0) return true;

        await tx.$executeRaw(Prisma.sql`
          INSERT INTO mensajes_telemetria (
            id_mensaje, dispositivo_id, t_dispositivo, t_recepcion, lat, lng,
            precision_m, velocidad_kmh, rumbo, altitud_m, movimiento,
            nivel_bateria, odometro_reportado_km, payload_original, resultado
          ) VALUES (
            ${dto.idMensaje}, ${dispositivoId}, ${tDispositivoDate}, ${receivedAt}, ${dto.lat}, ${dto.lng},
            ${dto.precisionM}, ${dto.velocidadKmh ?? null}, ${dto.rumbo ?? null}, ${dto.altitudM ?? null},
            ${dto.movimiento ?? null}, ${dto.nivelBateria ?? null}, ${dto.odometroReportadoKm ?? null},
            ${JSON.stringify(dto.payloadOriginal ?? {})}::jsonb, ${resultado}
          )
        `);

        if (resultado === 'VALIDO' && device.vehiculoId) {
          await tx.posicion.upsert({
            where: { dispositivoId_tDispositivo: { dispositivoId, tDispositivo: tDispositivoDate } },
            update: {},
            create: {
              dispositivoId,
              vehiculoId: device.vehiculoId,
              tDispositivo: tDispositivoDate,
              tRecepcion: receivedAt,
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
        }

        await tx.dispositivo.update({
          where: { id: dispositivoId },
          data: { lastSeenAt: receivedAt },
        });
        return false;
      });
      if (duplicate) return { status: 'DUPLICADO', idMensaje: dto.idMensaje };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        this.logger.debug(`Mensaje duplicado ignorado: ${dto.idMensaje}`);
        return { status: 'DUPLICADO', idMensaje: dto.idMensaje };
      }
      throw error;
    }

    return { status: resultado, idMensaje: dto.idMensaje, acceptedAt: receivedAt.toISOString() };
  }

  private async authenticateDevice(deviceKey: string | undefined) {
    if (!deviceKey) throw new UnauthorizedException('Falta la cabecera X-Device-Key');
    const digest = createHash('sha256').update(deviceKey).digest('hex');
    const device = await this.prismaService.client.dispositivo.findFirst({ where: { credencialHash: digest } });

    if (!device?.activo) throw new UnauthorizedException('Credencial de dispositivo inválida o revocada');
    return device;
  }

  async ingestBatch(deviceKey: string | undefined, dtos: TelemetryPositionDto[]) {
    const results = await Promise.allSettled(
      dtos.map((dto) => this.ingest(deviceKey, dto)),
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

  async getLatestPosition(vehiculoId: bigint) {
    const pos = await this.prismaService.client.posicion.findFirst({
      where: { vehiculoId },
      orderBy: { tDispositivo: 'desc' },
    });

    if (!pos) {
      throw new NotFoundException(`No hay posiciones registradas para el vehículo ${vehiculoId}`);
    }

    const ageMs = Date.now() - pos.tRecepcion.getTime();
    return {
      vehiculoId: pos.vehiculoId.toString(),
      dispositivoId: pos.dispositivoId.toString(),
      lat: pos.lat,
      lng: pos.lng,
      precisionM: pos.precisionM.toNumber(),
      tDispositivo: pos.tDispositivo.toISOString(),
      tRecepcion: pos.tRecepcion.toISOString(),
      quality: 'VALIDO',
      freshness: ageMs <= 60_000 ? 'CURRENT' : ageMs <= 5 * 60_000 ? 'STALE' : 'OFFLINE',
      velocidadKmh: pos.velocidadKmh ? pos.velocidadKmh.toNumber() : undefined,
      rumbo: pos.rumbo,
      nivelBateria: pos.nivelBateria,
    };
  }

  async getPositionHistory(vehiculoId: bigint, limitValue?: string, cursor?: string, from?: string, to?: string) {
    const limit = this.parseBoundedInteger(limitValue, 50, 1, 200, 'limit');
    const fromDate = this.parseDate(from, 'from');
    const toDate = this.parseDate(to, 'to');
    const cursorDate = this.parseDate(cursor, 'cursor');
    const positions = await this.prismaService.client.posicion.findMany({
      where: {
        vehiculoId,
        tDispositivo: {
          gte: fromDate,
          lte: toDate,
          lt: cursorDate,
        },
      },
      orderBy: { tDispositivo: 'desc' },
      take: limit + 1,
    });

    const hasMore = positions.length > limit;
    const page = hasMore ? positions.slice(0, limit) : positions;
    const items = page.map((pos) => ({
      vehiculoId: pos.vehiculoId.toString(),
      dispositivoId: pos.dispositivoId.toString(),
      lat: pos.lat,
      lng: pos.lng,
      precisionM: pos.precisionM.toNumber(),
      tDispositivo: pos.tDispositivo.toISOString(),
      tRecepcion: pos.tRecepcion.toISOString(),
      quality: 'VALIDO',
      velocidadKmh: pos.velocidadKmh ? pos.velocidadKmh.toNumber() : undefined,
      rumbo: pos.rumbo,
      nivelBateria: pos.nivelBateria,
    }));
    return { items, nextCursor: hasMore ? page.at(-1)?.tDispositivo.toISOString() : null };
  }

  async getRoute(vehiculoId: bigint, from?: string, to?: string) {
    const positions = await this.prismaService.client.posicion.findMany({
      where: { vehiculoId, tDispositivo: { gte: this.parseDate(from, 'from'), lte: this.parseDate(to, 'to') } },
      orderBy: { tDispositivo: 'asc' },
      take: 10_000,
    });
    let distanceMeters = 0;
    for (let index = 1; index < positions.length; index += 1) {
      distanceMeters += haversineMeters(positions[index - 1], positions[index]);
    }
    return {
      vehiculoId: vehiculoId.toString(),
      distanceKm: Number((distanceMeters / 1000).toFixed(3)),
      points: positions.map((position) => ({ lat: position.lat, lng: position.lng, timestamp: position.tDispositivo.toISOString() })),
      truncated: positions.length === 10_000,
    };
  }

  private parseBoundedInteger(value: string | undefined, fallback: number, min: number, max: number, name: string) {
    if (value === undefined) return fallback;
    if (!/^\d+$/.test(value)) throw new BadRequestException(`${name} debe ser un entero`);
    const parsed = Number(value);
    if (parsed < min || parsed > max) throw new BadRequestException(`${name} debe estar entre ${min} y ${max}`);
    return parsed;
  }

  private parseDate(value: string | undefined, name: string) {
    if (!value) return undefined;
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) throw new BadRequestException(`${name} debe ser una fecha ISO válida`);
    return parsed;
  }
}
