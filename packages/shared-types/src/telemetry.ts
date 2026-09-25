export interface TelemetryMessageDto {
  idMensaje: string;
  tDispositivo: string; // ISO string
  lat: number;
  lng: number;
  precisionM: number;
  velocidadKmh?: number;
  rumbo?: number;
  altitudM?: number;
  movimiento?: boolean;
  nivelBateria?: number;
  payloadOriginal?: Record<string, unknown>;
}

export interface LatestPositionDto {
  vehiculoId: string;
  dispositivoId: string;
  lat: number;
  lng: number;
  tDispositivo: string;
  velocidadKmh?: number;
  rumbo?: number;
  nivelBateria?: number;
}
