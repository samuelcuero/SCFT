const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4001/api/v1';

export interface Vehicle {
  id: string;
  placa: string;
  marca: string;
  modelo: string;
  tipo: string;
  anio: number;
  odometroActualKm: number;
  estado: 'DISPONIBLE' | 'EN_RUTA' | 'EN_MANTENIMIENTO' | 'FUERA_SERVICIO';
}

export interface LatestTelemetry {
  vehiculoId: string;
  dispositivoId: string;
  lat: number;
  lng: number;
  precisionM: number;
  tDispositivo: string;
  tRecepcion: string;
  freshness: 'CURRENT' | 'STALE' | 'OFFLINE';
  velocidadKmh?: number;
  nivelBateria?: number;
}

function managementHeaders(): HeadersInit {
  const token = process.env.MANAGEMENT_API_KEY;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function apiFetch(path: string) {
  const res = await fetch(`${API_URL}${path}`, { cache: 'no-store', headers: managementHeaders() });
  if (!res.ok) throw new Error(`SCTF API respondió ${res.status}`);
  return res.json();
}

export async function fetchVehicles(): Promise<Vehicle[]> {
  return apiFetch('/vehicles');
}

export async function fetchVehicle(id: string): Promise<Vehicle> {
  return apiFetch(`/vehicles/${id}`);
}

export async function fetchLatestTelemetry(vehiculoId: string): Promise<LatestTelemetry> {
  return apiFetch(`/telemetry/vehicles/${vehiculoId}/latest`);
}
