'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { ApiError, apiRequest, toApiError } from '@/lib/api';

const text = (data: FormData, name: string) => String(data.get(name) ?? '').trim();
const number = (data: FormData, name: string) => Number(data.get(name));

export interface ActionResult {
  success: boolean;
  message: string;
  redirect?: string;
}

async function runAction(
  request: () => Promise<unknown>,
  paths: string[],
  successMessage = 'Operación completada',
): Promise<ActionResult> {
  try {
    await request();
    revalidatePath('/');
    for (const path of paths) revalidatePath(path);
    return { success: true, message: successMessage };
  } catch (error) {
    const message = error instanceof ApiError ? error.message : toApiError(error, 'No fue posible completar la operación').message;
    return { success: false, message };
  }
}

async function redirectFormAction(
  destinationPath: string,
  request: () => Promise<unknown>,
  successMessage = 'Operación completada',
): Promise<void> {
  const [pathname, existingQuery = ''] = destinationPath.split('?');
  const result = await runAction(request, [pathname], successMessage);
  const params = new URLSearchParams(existingQuery);
  if (result.success) {
    params.set('success', result.message);
  } else {
    params.set('error', result.message);
  }
  redirect(`${pathname}?${params}`);
}

function isFormData(value: unknown): value is FormData {
  return typeof FormData !== 'undefined' && value instanceof FormData;
}

export async function createVehicle(data: FormData): Promise<void>;
export async function createVehicle(prev: ActionResult, data: FormData): Promise<ActionResult>;
export async function createVehicle(first: FormData | ActionResult, second?: FormData): Promise<void | ActionResult> {
  const data = isFormData(first) ? first : second!;
  const request = () => apiRequest('/vehicles', {
    method: 'POST',
    body: JSON.stringify({
      placa: text(data, 'placa').toUpperCase(),
      marca: text(data, 'marca'),
      modelo: text(data, 'modelo'),
      tipo: text(data, 'tipo'),
      anio: number(data, 'anio'),
      odometroInicialKm: number(data, 'odometroInicialKm'),
    }),
  });
  return isFormData(first)
    ? redirectFormAction('/vehicles', request)
    : runAction(request, ['/vehicles']);
}

export async function createDriver(data: FormData): Promise<void>;
export async function createDriver(prev: ActionResult, data: FormData): Promise<ActionResult>;
export async function createDriver(first: FormData | ActionResult, second?: FormData): Promise<void | ActionResult> {
  const data = isFormData(first) ? first : second!;
  const request = () => apiRequest('/drivers', {
    method: 'POST',
    body: JSON.stringify({
      nombre: text(data, 'nombre'),
      identificacion: text(data, 'identificacion'),
      licencia: text(data, 'licencia'),
      vencimientoLicencia: text(data, 'vencimientoLicencia'),
    }),
  });
  return isFormData(first)
    ? redirectFormAction('/drivers', request)
    : runAction(request, ['/drivers']);
}

export async function createTrip(data: FormData): Promise<void>;
export async function createTrip(prev: ActionResult, data: FormData): Promise<ActionResult>;
export async function createTrip(first: FormData | ActionResult, second?: FormData): Promise<void | ActionResult> {
  const data = isFormData(first) ? first : second!;
  const request = () => apiRequest('/trips', {
    method: 'POST',
    body: JSON.stringify({
      vehiculoId: text(data, 'vehiculoId'),
      conductorId: text(data, 'conductorId'),
      origen: text(data, 'origen'),
      destino: text(data, 'destino'),
      kmInicial: number(data, 'kmInicial'),
      fleteBruto: number(data, 'fleteBruto'),
    }),
  });
  return isFormData(first)
    ? redirectFormAction('/trips', request)
    : runAction(request, ['/trips']);
}

export async function startTrip(prev: ActionResult, data: FormData): Promise<ActionResult>;
export async function startTrip(id: string, data?: FormData): Promise<void>;
export async function startTrip(first: string | ActionResult, second?: FormData): Promise<void | ActionResult> {
  const id = typeof first === 'string' ? first : text(second!, 'tripId');
  const request = () => apiRequest(`/trips/${id}/start`, { method: 'PATCH' });
  const message = `Viaje ${id} iniciado`;
  return typeof first === 'string'
    ? redirectFormAction('/trips', request, message)
    : runAction(request, ['/trips'], message);
}

export async function cancelTrip(prev: ActionResult, data: FormData): Promise<ActionResult>;
export async function cancelTrip(id: string, data?: FormData): Promise<void>;
export async function cancelTrip(first: string | ActionResult, second?: FormData): Promise<void | ActionResult> {
  const id = typeof first === 'string' ? first : text(second!, 'tripId');
  const request = () => apiRequest(`/trips/${id}/cancel`, { method: 'PATCH' });
  const message = `Viaje ${id} cancelado`;
  return typeof first === 'string'
    ? redirectFormAction('/trips', request, message)
    : runAction(request, ['/trips'], message);
}

export async function finishTrip(prev: ActionResult, data: FormData): Promise<ActionResult>;
export async function finishTrip(id: string, data: FormData): Promise<void>;
export async function finishTrip(first: string | ActionResult, second: FormData): Promise<void | ActionResult> {
  const id = typeof first === 'string' ? first : text(second, 'tripId');
  const kmFinal = number(second, 'kmFinal');
  const request = () => apiRequest(`/trips/${id}/finish`, {
    method: 'PATCH',
    body: JSON.stringify({ kmFinal }),
  });
  const message = `Viaje ${id} finalizado`;
  return typeof first === 'string'
    ? redirectFormAction('/trips', request, message)
    : runAction(request, ['/trips'], message);
}

export async function createMaintenancePlan(data: FormData): Promise<void>;
export async function createMaintenancePlan(prev: ActionResult, data: FormData): Promise<ActionResult>;
export async function createMaintenancePlan(first: FormData | ActionResult, second?: FormData): Promise<void | ActionResult> {
  const data = isFormData(first) ? first : second!;
  const request = () => apiRequest('/maintenance/plans', {
    method: 'POST',
    body: JSON.stringify({
      vehiculoId: text(data, 'vehiculoId'),
      nombreTarea: text(data, 'nombreTarea'),
      intervaloKm: number(data, 'intervaloKm') || undefined,
      intervaloDias: number(data, 'intervaloDias') || undefined,
      umbralAlertaPct: 80,
    }),
  });
  return isFormData(first)
    ? redirectFormAction('/maintenance', request)
    : runAction(request, ['/maintenance']);
}

export async function attendAlert(prev: ActionResult, data: FormData): Promise<ActionResult>;
export async function attendAlert(id: string, data?: FormData): Promise<void>;
export async function attendAlert(first: string | ActionResult, second?: FormData): Promise<void | ActionResult> {
  const id = typeof first === 'string' ? first : text(second!, 'alertId');
  const request = () => apiRequest(`/maintenance/alerts/${id}/attend`, { method: 'POST' });
  const message = 'Alerta atendida';
  return typeof first === 'string'
    ? redirectFormAction('/maintenance', request, message)
    : runAction(request, ['/maintenance'], message);
}

export async function createExpense(data: FormData): Promise<void>;
export async function createExpense(prev: ActionResult, data: FormData): Promise<ActionResult>;
export async function createExpense(first: FormData | ActionResult, second?: FormData): Promise<void | ActionResult> {
  const data = isFormData(first) ? first : second!;
  const viajeId = text(data, 'viajeId');
  const request = () => apiRequest('/finance/expenses', {
    method: 'POST',
    body: JSON.stringify({
      viajeId,
      categoriaId: text(data, 'categoriaId'),
      valor: number(data, 'valor'),
      fechaGasto: text(data, 'fechaGasto'),
      descripcion: text(data, 'descripcion') || undefined,
    }),
  });
  return isFormData(first)
    ? redirectFormAction(viajeId ? `/finance?tripId=${viajeId}` : '/finance', request)
    : runAction(request, ['/finance']);
}

export async function createIncome(data: FormData): Promise<void>;
export async function createIncome(prev: ActionResult, data: FormData): Promise<ActionResult>;
export async function createIncome(first: FormData | ActionResult, second?: FormData): Promise<void | ActionResult> {
  const data = isFormData(first) ? first : second!;
  const viajeId = text(data, 'viajeId');
  const request = () => apiRequest('/finance/incomes', {
    method: 'POST',
    body: JSON.stringify({
      viajeId,
      concepto: text(data, 'concepto'),
      valor: number(data, 'valor'),
    }),
  });
  return isFormData(first)
    ? redirectFormAction(viajeId ? `/finance?tripId=${viajeId}` : '/finance', request)
    : runAction(request, ['/finance']);
}

export interface DeviceProvisionState {
  deviceKey?: string;
  error?: string;
  warning?: string;
  success?: boolean;
}

export async function provisionDevice(_prev: DeviceProvisionState, data: FormData): Promise<DeviceProvisionState> {
  const vehicleId = text(data, 'vehiculoId');
  try {
    const result = await apiRequest<{ deviceKey: string; warning: string }>('/devices', {
      method: 'POST',
      body: JSON.stringify({ serie: text(data, 'serie'), vehiculoId: vehicleId || undefined }),
    });
    revalidatePath('/vehicles');
    return { deviceKey: result.deviceKey, warning: result.warning, success: true };
  } catch (cause) {
    return { error: cause instanceof ApiError ? cause.message : 'No fue posible provisionar el dispositivo', success: false };
  }
}

export async function closeTripFinancially(prev: ActionResult, data: FormData): Promise<ActionResult>;
export async function closeTripFinancially(id: string, data: FormData): Promise<void>;
export async function closeTripFinancially(first: string | ActionResult, second: FormData): Promise<void | ActionResult> {
  const id = typeof first === 'string' ? first : text(second, 'tripId');
  const request = () => apiRequest(`/finance/trips/${id}/close`, {
    method: 'POST',
    body: JSON.stringify({ observaciones: text(second, 'observaciones') || undefined }),
  });
  const message = `Viaje ${id} cerrado financieramente`;
  return typeof first === 'string'
    ? redirectFormAction(`/finance?tripId=${id}`, request, message)
    : runAction(request, ['/finance'], message);
}

export async function reopenTripFinancially(prev: ActionResult, data: FormData): Promise<ActionResult>;
export async function reopenTripFinancially(id: string, data: FormData): Promise<void>;
export async function reopenTripFinancially(first: string | ActionResult, second: FormData): Promise<void | ActionResult> {
  const id = typeof first === 'string' ? first : text(second, 'tripId');
  const request = () => apiRequest(`/finance/trips/${id}/reopen`, {
    method: 'POST',
    body: JSON.stringify({ motivo: text(second, 'motivo') }),
  });
  const message = `Viaje ${id} reabierto`;
  return typeof first === 'string'
    ? redirectFormAction(`/finance?tripId=${id}`, request, message)
    : runAction(request, ['/finance'], message);
}