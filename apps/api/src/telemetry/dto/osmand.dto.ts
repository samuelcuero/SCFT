import { BadRequestException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import type { TelemetryPositionDto } from './telemetry.dto';

const numericString = z.string().trim().regex(/^-?\d+(?:\.\d+)?$/).transform(Number);

const OsmAndQuerySchema = z.object({
  id: z.string().trim().min(16).max(200),
  timestamp: z.string().trim().min(1),
  lat: numericString.pipe(z.number().min(-90).max(90)),
  lon: numericString.pipe(z.number().min(-180).max(180)),
  accuracy: numericString.pipe(z.number().min(0).max(10_000)),
  valid: z.enum(['true', 'false', '1', '0']).optional(),
  speed: numericString.pipe(z.number().min(0).max(270)).optional(),
  bearing: numericString.pipe(z.number().min(0).max(360)).optional(),
  altitude: numericString.pipe(z.number().min(-500).max(10_000)).optional(),
  batt: numericString.pipe(z.number().min(0).max(100)).optional(),
}).passthrough();

function parseTimestamp(value: string) {
  if (/^\d+$/.test(value)) {
    const numeric = Number(value);
    if (!Number.isSafeInteger(numeric) || numeric <= 0) throw new BadRequestException('timestamp inválido');
    const parsed = new Date(numeric < 100_000_000_000 ? numeric * 1000 : numeric);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) throw new BadRequestException('timestamp inválido');
  return parsed;
}

export function readOsmAndCredential(query: Record<string, unknown>) {
  const parsed = z.string().trim().min(16).max(200).safeParse(query.id);
  if (!parsed.success) throw new BadRequestException('id de dispositivo OsmAnd inválido');
  return parsed.data;
}

export function normalizeOsmAndQuery(query: Record<string, unknown>, deviceId: bigint): TelemetryPositionDto {
  const parsed = OsmAndQuerySchema.safeParse(query);
  if (!parsed.success) {
    throw new BadRequestException({ message: 'Trama OsmAnd inválida', errors: parsed.error.issues });
  }
  const acquiredAt = parseTimestamp(parsed.data.timestamp);
  return {
    idMensaje: createHash('sha256').update(`${deviceId}:${acquiredAt.getTime()}`).digest('hex'),
    tDispositivo: acquiredAt.toISOString(),
    lat: parsed.data.lat,
    lng: parsed.data.lon,
    precisionM: parsed.data.accuracy,
    velocidadKmh: parsed.data.speed === undefined ? undefined : parsed.data.speed * 1.852,
    rumbo: parsed.data.bearing === undefined ? undefined : Math.round(parsed.data.bearing),
    altitudM: parsed.data.altitude,
    nivelBateria: parsed.data.batt === undefined ? undefined : Math.round(parsed.data.batt),
    reportedValid: parsed.data.valid === undefined || parsed.data.valid === 'true' || parsed.data.valid === '1',
    payloadOriginal: { protocol: 'osmand', valid: parsed.data.valid },
  };
}
