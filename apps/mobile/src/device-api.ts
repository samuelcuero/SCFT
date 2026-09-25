import { getApiBaseUrl } from './environment';

const REQUEST_TIMEOUT_MS = 15_000;

export type CurrentDevice = {
  id: string;
  serie: string;
  active: boolean;
  lastSeenAt: string | null;
  vehicle: { id: string; placa: string; marca: string; modelo: string } | null;
  telemetry: { intervalSeconds: number; accuracy: 'HIGH'; ingestionUrl: string };
};

export class DeviceApiError extends Error {
  constructor(public readonly status: number, message: string) { super(message); this.name = 'DeviceApiError'; }
}

export async function getCurrentDevice(credential: string): Promise<CurrentDevice> {
  // Configuration failures should retain their actionable message in the UI.
  const apiBaseUrl = getApiBaseUrl();
  let response: Response;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    response = await fetch(`${apiBaseUrl}/devices/me`, {
      headers: { 'X-Device-Key': credential },
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new DeviceApiError(0, 'SCTF tardó demasiado en responder. Revise la red y el servidor.');
    }
    throw new DeviceApiError(0, 'No se pudo conectar con SCTF. Revise la red y la URL del servidor.');
  } finally {
    clearTimeout(timeout);
  }
  if (!response.ok) {
    if (response.status === 401) throw new DeviceApiError(401, 'La clave no es válida, fue rotada o el dispositivo está revocado.');
    throw new DeviceApiError(response.status, `SCTF respondió con estado ${response.status}.`);
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new DeviceApiError(0, 'SCTF devolvió una respuesta inválida.');
  }
  if (!isCurrentDevice(body)) throw new DeviceApiError(0, 'SCTF devolvió una configuración incompleta.');
  if (!body.active) throw new DeviceApiError(401, 'El dispositivo está revocado.');
  return body;
}

function isCurrentDevice(value: unknown): value is CurrentDevice {
  if (!value || typeof value !== 'object') return false;
  const device = value as Partial<CurrentDevice>;
  const telemetry = device.telemetry;
  return typeof device.id === 'string'
    && typeof device.serie === 'string'
    && typeof device.active === 'boolean'
    && (device.lastSeenAt === null || typeof device.lastSeenAt === 'string')
    && (device.vehicle === null || isVehicle(device.vehicle))
    && !!telemetry
    && Number.isInteger(telemetry.intervalSeconds)
    && telemetry.intervalSeconds >= 10
    && telemetry.intervalSeconds <= 3600
    && telemetry.accuracy === 'HIGH'
    && typeof telemetry.ingestionUrl === 'string';
}

function isVehicle(value: unknown): value is NonNullable<CurrentDevice['vehicle']> {
  if (!value || typeof value !== 'object') return false;
  const vehicle = value as Partial<NonNullable<CurrentDevice['vehicle']>>;
  return typeof vehicle.id === 'string'
    && typeof vehicle.placa === 'string'
    && typeof vehicle.marca === 'string'
    && typeof vehicle.modelo === 'string';
}
