export type VehicleState = 'DISPONIBLE' | 'EN_RUTA' | 'EN_MANTENIMIENTO' | 'FUERA_SERVICIO';
export type TripState = 'PROGRAMADO' | 'EN_CURSO' | 'FINALIZADO' | 'CANCELADO';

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

export interface Vehicle {
  id: string;
  placa: string;
  marca: string;
  modelo: string;
  tipo: string;
  anio: number | null;
  odometroActualKm: number;
  estado: VehicleState;
}

export interface Driver {
  id: string;
  nombre: string;
  identificacion: string;
  licencia: string;
  vencimientoLicencia: string;
  activo: boolean;
}

export interface Trip {
  id: string;
  vehiculoId: string;
  conductorId: string;
  origen: string;
  destino: string;
  estado: TripState;
  kmInicial: number | null;
  kmFinal?: number | null;
  fleteBruto?: number;
  cierreFinanciero?: string | null;
  fechaInicio: string | null;
  vehiculo?: Pick<Vehicle, 'id' | 'placa' | 'marca' | 'modelo'>;
  conductor?: Pick<Driver, 'id' | 'nombre' | 'identificacion'>;
}

export interface MaintenancePlan {
  id: string;
  vehiculoId: string;
  nombreTarea: string;
  intervaloKm?: number;
  intervaloDias?: number;
  activo: boolean;
  vehiculo?: Pick<Vehicle, 'id' | 'placa'>;
}

export interface Alert {
  id: string;
  tipo: string;
  entidadTipo: string;
  entidadId: string;
  estado: string;
  generadaEn: string;
}

export interface ExpenseCategory {
  id: string;
  nombre: string;
  tipo: string;
}

export interface FinancialSummary {
  viajeId: string;
  fleteBruto?: number;
  totalGastos: number;
  totalIngresos: number;
  margenNeto: number;
  margenPct: number;
}
