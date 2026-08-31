import type { TelemetryPositionDto } from './dto/telemetry.dto';

export type TelemetryQuality = 'VALIDO' | 'INVALIDO';

export function evaluateTelemetryQuality(position: TelemetryPositionDto): TelemetryQuality {
  if (position.precisionM > 50) return 'INVALIDO';
  if (position.velocidadKmh !== undefined && position.velocidadKmh > 160) return 'INVALIDO';
  if (position.lat === 0 && position.lng === 0) return 'INVALIDO';
  return 'VALIDO';
}

export function haversineMeters(from: { lat: number; lng: number }, to: { lat: number; lng: number }) {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const earthRadius = 6_371_000;
  const deltaLat = radians(to.lat - from.lat);
  const deltaLng = radians(to.lng - from.lng);
  const a = Math.sin(deltaLat / 2) ** 2
    + Math.cos(radians(from.lat)) * Math.cos(radians(to.lat)) * Math.sin(deltaLng / 2) ** 2;
  return 2 * earthRadius * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
