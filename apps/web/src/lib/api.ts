import 'server-only';
import type {
  Alert,
  Driver,
  ExpenseCategory,
  FinancialSummary,
  LatestTelemetry,
  MaintenancePlan,
  Readiness,
  Trip,
  Vehicle,
} from '@sctf/shared-types';

export type {
  Alert,
  Driver,
  ExpenseCategory,
  FinancialSummary,
  LatestTelemetry,
  MaintenancePlan,
  Readiness,
  Trip,
  Vehicle,
};

export class ApiError extends Error {
  constructor(public readonly status: number, message: string, public readonly correlationId?: string) { super(message); }
}

export function toApiError(cause: unknown, fallback = 'No fue posible completar la solicitud'): ApiError {
  if (cause instanceof ApiError) return cause;
  if (cause instanceof Error) return new ApiError(500, cause.message);
  return new ApiError(500, fallback);
}

function configuration() {
  const apiUrl = process.env.SCTF_API_URL;
  const token = process.env.MANAGEMENT_API_KEY;
  if (!apiUrl || !token) throw new ApiError(0, 'Faltan SCTF_API_URL o MANAGEMENT_API_KEY en apps/web/.env.local');
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_TEMP_MANAGEMENT_AUTH !== 'true') throw new ApiError(0, 'La autenticación temporal está deshabilitada en producción');
  return { apiUrl: apiUrl.replace(/\/$/, ''), token };
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { apiUrl, token } = configuration();
  let response: Response;
  try {
    response = await fetch(`${apiUrl}${path}`, { ...init, cache: 'no-store', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...init.headers } });
  } catch { throw new ApiError(0, 'No fue posible conectar con la API de SCTF'); }
  const payload = await response.json().catch(() => null) as { error?: { message?: string; correlationId?: string } } | null;
  if (!response.ok) throw new ApiError(response.status, payload?.error?.message || `SCTF API respondió ${response.status}`, payload?.error?.correlationId);
  return payload as T;
}

export const fetchReadiness = () => apiRequest<Readiness>('/health/ready');
export const fetchVehicles = () => apiRequest<Vehicle[]>('/vehicles');
export const fetchVehicle = (id: string) => apiRequest<Vehicle>(`/vehicles/${id}`);
export const fetchDrivers = () => apiRequest<Driver[]>('/drivers');
export const fetchTrips = (estado?: string) => apiRequest<Trip[]>(`/trips${estado ? `?estado=${encodeURIComponent(estado)}` : ''}`);
export const fetchMaintenancePlans = () => apiRequest<MaintenancePlan[]>('/maintenance/plans');
export const fetchAlerts = () => apiRequest<Alert[]>('/maintenance/alerts');
export const fetchExpenseCategories = () => apiRequest<ExpenseCategory[]>('/finance/categories');
export const fetchFinancialSummary = (tripId: string) => apiRequest<FinancialSummary>(`/finance/trips/${tripId}`);
export const fetchLatestTelemetry = (vehicleId: string) => apiRequest<LatestTelemetry>(`/telemetry/vehicles/${vehicleId}/latest`);
