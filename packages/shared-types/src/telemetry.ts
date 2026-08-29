export interface TelemetryMessageDto {
  idMensaje: string;
  dispositivoId: number;
  tDispositivo: string; // ISO string
  lat: number;
  lng: number;
  precisionM: number;
  velocidadKmh?: number;
  rumbo?: number;
  altitudM?: number;
  movimiento?: boolean;
  nivelBateria?: number;
  payloadOriginal?: Record<string, any>;
}

export interface LatestPositionDto {
  vehiculoId: number;
  dispositivoId: number;
  lat: number;
  lng: number;
  tDispositivo: string;
  velocidadKmh?: number;
  rumbo?: number;
  nivelBateria?: number;
}
