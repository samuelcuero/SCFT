'use server';

import { revalidatePath } from 'next/cache';
<<<<<<< HEAD
import { ApiError, apiRequest } from '@/lib/api';
=======
import { redirect } from 'next/navigation';
import { apiRequest, toApiError } from '@/lib/api';
>>>>>>> 25ecd98364cc04e0a740d3fdfc84f8bc57ac4060

const text = (data: FormData, name: string) => String(data.get(name) ?? '').trim();
const number = (data: FormData, name: string) => Number(data.get(name));

<<<<<<< HEAD
export interface ActionResult {
  success: boolean;
  message: string;
  redirect?: string;
=======
async function mutate(path: string, request: () => Promise<unknown>) {
  const [pathname, existingQuery = ''] = path.split('?');
  const params = new URLSearchParams(existingQuery);
  params.set('success', 'Operación completada');
  let destination = `${pathname}?${params}`;
  try { await request(); revalidatePath(pathname); revalidatePath('/'); }
  catch (error) { const message = toApiError(error).message; params.delete('success'); params.set('error', message); destination = `${pathname}?${params}`; }
  redirect(destination);
>>>>>>> 25ecd98364cc04e0a740d3fdfc84f8bc57ac4060
}

async function handleAction(request: () => Promise<unknown>): Promise<ActionResult> {
  try {
<<<<<<< HEAD
    await request();
    revalidatePath('/');
    return { success: true, message: 'Operación completada' };
  } catch (error) {
    const message = error instanceof ApiError ? error.message : 'No fue posible completar la operación';
    return { success: false, message };
=======
    const result = await apiRequest<{ deviceKey: string; warning: string }>('/devices', { method: 'POST', body: JSON.stringify({ serie: text(data, 'serie'), vehiculoId: vehicleId || undefined }) });
    revalidatePath('/vehicles');
    return { deviceKey: result.deviceKey, warning: result.warning };
  } catch (cause) {
    return { error: toApiError(cause, 'No fue posible provisionar el dispositivo').message };
>>>>>>> 25ecd98364cc04e0a740d3fdfc84f8bc57ac4060
  }
}

export async function createVehicle(_prev: ActionResult, data: FormData): Promise<ActionResult> {
  const result = await handleAction(() => apiRequest('/vehicles', {
    method: 'POST',
    body: JSON.stringify({
      placa: text(data, 'placa').toUpperCase(),
      marca: text(data, 'marca'),
      modelo: text(data, 'modelo'),
      tipo: text(data, 'tipo'),
      anio: number(data, 'anio'),
      odometroInicialKm: number(data, 'odometroInicialKm'),
    }),
  }));
  if (result.success) revalidatePath('/vehicles');
  return result;
}

export async function createDriver(_prev: ActionResult, data: FormData): Promise<ActionResult> {
  const result = await handleAction(() => apiRequest('/drivers', {
    method: 'POST',
    body: JSON.stringify({
      nombre: text(data, 'nombre'),
      identificacion: text(data, 'identificacion'),
      licencia: text(data, 'licencia'),
      vencimientoLicencia: text(data, 'vencimientoLicencia'),
    }),
  }));
  if (result.success) revalidatePath('/drivers');
  return result;
}

export async function createTrip(_prev: ActionResult, data: FormData): Promise<ActionResult> {
  const result = await handleAction(() => apiRequest('/trips', {
    method: 'POST',
    body: JSON.stringify({
      vehiculoId: text(data, 'vehiculoId'),
      conductorId: text(data, 'conductorId'),
      origen: text(data, 'origen'),
      destino: text(data, 'destino'),
      kmInicial: number(data, 'kmInicial'),
      fleteBruto: number(data, 'fleteBruto'),
    }),
  }));
  if (result.success) revalidatePath('/trips');
  return result;
}

export async function startTrip(_prev: ActionResult, data: FormData): Promise<ActionResult> {
  const id = text(data, 'tripId');
  const result = await handleAction(() => apiRequest(`/trips/${id}/start`, { method: 'PATCH' }));
  if (result.success) {
    revalidatePath('/trips');
    revalidatePath('/');
    result.message = `Viaje ${id} iniciado`;
  }
  return result;
}

export async function cancelTrip(_prev: ActionResult, data: FormData): Promise<ActionResult> {
  const id = text(data, 'tripId');
  const result = await handleAction(() => apiRequest(`/trips/${id}/cancel`, { method: 'PATCH' }));
  if (result.success) {
    revalidatePath('/trips');
    revalidatePath('/');
    result.message = `Viaje ${id} cancelado`;
  }
  return result;
}

export async function finishTrip(_prev: ActionResult, data: FormData): Promise<ActionResult> {
  const id = text(data, 'tripId');
  const kmFinal = number(data, 'kmFinal');
  const result = await handleAction(() => apiRequest(`/trips/${id}/finish`, {
    method: 'PATCH',
    body: JSON.stringify({ kmFinal }),
  }));
  if (result.success) {
    revalidatePath('/trips');
    revalidatePath('/');
    result.message = `Viaje ${id} finalizado`;
  }
  return result;
}

export async function createMaintenancePlan(_prev: ActionResult, data: FormData): Promise<ActionResult> {
  const result = await handleAction(() => apiRequest('/maintenance/plans', {
    method: 'POST',
    body: JSON.stringify({
      vehiculoId: text(data, 'vehiculoId'),
      nombreTarea: text(data, 'nombreTarea'),
      intervaloKm: number(data, 'intervaloKm') || undefined,
      intervaloDias: number(data, 'intervaloDias') || undefined,
      umbralAlertaPct: 80,
    }),
  }));
  if (result.success) revalidatePath('/maintenance');
  return result;
}

export async function attendAlert(_prev: ActionResult, data: FormData): Promise<ActionResult> {
  const id = text(data, 'alertId');
  const result = await handleAction(() => apiRequest(`/maintenance/alerts/${id}/attend`, { method: 'POST' }));
  if (result.success) {
    revalidatePath('/maintenance');
    result.message = `Alerta atendida`;
  }
  return result;
}

export async function createExpense(_prev: ActionResult, data: FormData): Promise<ActionResult> {
  const result = await handleAction(() => apiRequest('/finance/expenses', {
    method: 'POST',
    body: JSON.stringify({
      viajeId: text(data, 'viajeId'),
      categoriaId: text(data, 'categoriaId'),
      valor: number(data, 'valor'),
      fechaGasto: text(data, 'fechaGasto'),
      descripcion: text(data, 'descripcion') || undefined,
    }),
  }));
  if (result.success) revalidatePath('/finance');
  return result;
}

export async function createIncome(_prev: ActionResult, data: FormData): Promise<ActionResult> {
  const result = await handleAction(() => apiRequest('/finance/incomes', {
    method: 'POST',
    body: JSON.stringify({
      viajeId: text(data, 'viajeId'),
      concepto: text(data, 'concepto'),
      valor: number(data, 'valor'),
    }),
  }));
  if (result.success) revalidatePath('/finance');
  return result;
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

export async function closeTripFinancially(_prev: ActionResult, data: FormData): Promise<ActionResult> {
  const id = text(data, 'tripId');
  const result = await handleAction(() => apiRequest(`/finance/trips/${id}/close`, {
    method: 'POST',
    body: JSON.stringify({ observaciones: text(data, 'observaciones') || undefined }),
  }));
  if (result.success) {
    revalidatePath('/finance');
    result.message = `Viaje ${id} cerrado financieramente`;
  }
  return result;
}

export async function reopenTripFinancially(_prev: ActionResult, data: FormData): Promise<ActionResult> {
  const id = text(data, 'tripId');
  const result = await handleAction(() => apiRequest(`/finance/trips/${id}/reopen`, {
    method: 'POST',
    body: JSON.stringify({ motivo: text(data, 'motivo') }),
  }));
  if (result.success) {
    revalidatePath('/finance');
    result.message = `Viaje ${id} reabierto`;
  }
  return result;
}