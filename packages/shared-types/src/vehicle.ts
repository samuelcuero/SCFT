export type VehicleState = 'DISPONIBLE' | 'EN_RUTA' | 'EN_MANTENIMIENTO' | 'FUERA_SERVICIO';

export interface VehicleDto {
  id: string;
  placa: string;
  marca: string;
  modelo: string;
  tipo: string;
  anio: number;
  odometroActualKm: number;
  estado: VehicleState;
  conductorId?: string | null;
}

export interface CreateVehicleDto {
  placa: string;
  marca: string;
  modelo: string;
  tipo: string;
  anio: number;
  odometroInicialKm?: number;
}
