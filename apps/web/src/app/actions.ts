'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { ApiError, apiRequest } from '@/lib/api';

const text = (data: FormData, name: string) => String(data.get(name) ?? '').trim();
const number = (data: FormData, name: string) => Number(data.get(name));

async function mutate(path: string, request: () => Promise<unknown>) {
  const [pathname, existingQuery = ''] = path.split('?');
  const params = new URLSearchParams(existingQuery);
  params.set('success', 'Operación completada');
  let destination = `${pathname}?${params}`;
  try { await request(); revalidatePath(pathname); revalidatePath('/'); }
  catch (error) { const message = error instanceof ApiError ? error.message : 'No fue posible completar la operación'; params.delete('success'); params.set('error', message); destination = `${pathname}?${params}`; }
  redirect(destination);
}

export async function createVehicle(data: FormData) {
  await mutate('/vehicles', () => apiRequest('/vehicles', { method: 'POST', body: JSON.stringify({ placa: text(data, 'placa'), marca: text(data, 'marca'), modelo: text(data, 'modelo'), tipo: text(data, 'tipo'), anio: number(data, 'anio'), odometroInicialKm: number(data, 'odometroInicialKm') }) }));
}
export async function createDriver(data: FormData) {
  await mutate('/drivers', () => apiRequest('/drivers', { method: 'POST', body: JSON.stringify({ nombre: text(data, 'nombre'), identificacion: text(data, 'identificacion'), licencia: text(data, 'licencia'), vencimientoLicencia: text(data, 'vencimientoLicencia') }) }));
}
export async function createTrip(data: FormData) {
  await mutate('/trips', () => apiRequest('/trips', { method: 'POST', body: JSON.stringify({ vehiculoId: text(data, 'vehiculoId'), conductorId: text(data, 'conductorId'), origen: text(data, 'origen'), destino: text(data, 'destino'), kmInicial: number(data, 'kmInicial'), fleteBruto: number(data, 'fleteBruto') }) }));
}
export async function startTrip(id: string) { await mutate('/trips', () => apiRequest(`/trips/${id}/start`, { method: 'PATCH' })); }
export async function cancelTrip(id: string) { await mutate('/trips', () => apiRequest(`/trips/${id}/cancel`, { method: 'PATCH' })); }
export async function finishTrip(id: string, data: FormData) { await mutate('/trips', () => apiRequest(`/trips/${id}/finish`, { method: 'PATCH', body: JSON.stringify({ kmFinal: number(data, 'kmFinal') }) })); }
export async function createMaintenancePlan(data: FormData) {
  await mutate('/maintenance', () => apiRequest('/maintenance/plans', { method: 'POST', body: JSON.stringify({ vehiculoId: text(data, 'vehiculoId'), nombreTarea: text(data, 'nombreTarea'), intervaloKm: number(data, 'intervaloKm') || undefined, intervaloDias: number(data, 'intervaloDias') || undefined, umbralAlertaPct: 80 }) }));
}
export async function attendAlert(id: string) { await mutate('/maintenance', () => apiRequest(`/maintenance/alerts/${id}/attend`, { method: 'POST' })); }
export async function createExpense(data: FormData) {
  await mutate('/finance', () => apiRequest('/finance/expenses', { method: 'POST', body: JSON.stringify({ viajeId: text(data, 'viajeId'), categoriaId: text(data, 'categoriaId'), valor: number(data, 'valor'), fechaGasto: text(data, 'fechaGasto'), descripcion: text(data, 'descripcion') || undefined }) }));
}
export async function createIncome(data: FormData) {
  await mutate('/finance', () => apiRequest('/finance/incomes', { method: 'POST', body: JSON.stringify({ viajeId: text(data, 'viajeId'), concepto: text(data, 'concepto'), valor: number(data, 'valor') }) }));
}
export interface DeviceProvisionState { deviceKey?: string; error?: string; warning?: string }
export async function provisionDevice(_previous: DeviceProvisionState, data: FormData): Promise<DeviceProvisionState> {
  const vehicleId = text(data, 'vehiculoId');
  try {
    const result = await apiRequest<{ deviceKey: string; warning: string }>('/devices', { method: 'POST', body: JSON.stringify({ serie: text(data, 'serie'), vehiculoId: vehicleId || undefined }) });
    revalidatePath('/vehicles');
    return { deviceKey: result.deviceKey, warning: result.warning };
  } catch (cause) {
    return { error: cause instanceof ApiError ? cause.message : 'No fue posible provisionar el dispositivo' };
  }
}
export async function closeTripFinancially(id: string, data: FormData) {
  await mutate(`/finance?tripId=${id}`, () => apiRequest(`/finance/trips/${id}/close`, { method: 'POST', body: JSON.stringify({ observaciones: text(data, 'observaciones') || undefined }) }));
}
export async function reopenTripFinancially(id: string, data: FormData) {
  await mutate(`/finance?tripId=${id}`, () => apiRequest(`/finance/trips/${id}/reopen`, { method: 'POST', body: JSON.stringify({ motivo: text(data, 'motivo') }) }));
}
