const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4001';

export async function fetchVehicles() {
  const res = await fetch(`${API_URL}/vehicles`);
  if (!res.ok) throw new Error('Error al cargar vehículos');
  return res.json();
}

export async function fetchVehicle(id: string) {
  const res = await fetch(`${API_URL}/vehicles/${id}`);
  if (!res.ok) throw new Error('Error al cargar el vehículo');
  return res.json();
}

export async function fetchLatestTelemetry(vehiculoId: string) {
  const res = await fetch(`${API_URL}/telemetry/vehicles/${vehiculoId}/latest`);
  if (!res.ok) throw new Error('No hay posición reciente');
  return res.json();
}
