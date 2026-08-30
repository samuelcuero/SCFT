const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4001/api/v1';

export async function fetchVehicles() {
  try {
    const res = await fetch(`${API_URL}/vehicles`, { next: { revalidate: 0 } });
    if (!res.ok) return [];
    return res.json();
  } catch (e) {
    return [];
  }
}

export async function fetchVehicle(id: string) {
  const res = await fetch(`${API_URL}/vehicles/${id}`, { next: { revalidate: 0 } });
  if (!res.ok) throw new Error('Error al cargar el vehículo');
  return res.json();
}

export async function fetchLatestTelemetry(vehiculoId: string) {
  const res = await fetch(`${API_URL}/telemetry/vehicles/${vehiculoId}/latest`, { next: { revalidate: 0 } });
  if (!res.ok) throw new Error('No hay posición reciente');
  return res.json();
}
