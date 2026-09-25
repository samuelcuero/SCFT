'use client';

import { ActionForm } from './form-action';
import { createMaintenancePlan, type ActionResult } from '@/app/actions';
import { SubmitButton } from './submit-button';
import type { Vehicle } from '@/lib/api';
import { revalidatePath } from 'next/cache';

interface Props {
  vehicles: Vehicle[];
}

const initialState: ActionResult = { success: false, message: '' };

export function CreateMaintenancePlanForm({ vehicles }: Props) {
  return (
    <ActionForm
      action={createMaintenancePlan}
      initialState={initialState}
      successMessage="Plan de mantenimiento creado"
      onSuccess={() => revalidatePath('/maintenance')}
    >
      {({ execute, isPending, state }) => (
        <>
          <div className="grid gap-4">
            <label htmlFor="vehiculoId" className="text-xs font-semibold text-slate-600">
              Vehículo
              <select
                required
                disabled={vehicles.length === 0}
                id="vehiculoId"
                name="vehiculoId"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 disabled:bg-slate-100"
              >
                <option value="">Seleccione</option>
                {vehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.placa} — {vehicle.marca} {vehicle.modelo}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor="nombreTarea" className="text-xs font-semibold text-slate-600">
              Nombre de la tarea
              <input
                required
                id="nombreTarea"
                name="nombreTarea"
                type="text"
                placeholder="Cambio de aceite"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                autoComplete="off"
              />
            </label>
            <label htmlFor="intervaloKm" className="text-xs font-semibold text-slate-600">
              Intervalo (km)
              <input
                id="intervaloKm"
                name="intervaloKm"
                type="number"
                min="0"
                step="1"
                placeholder="5000"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                inputMode="numeric"
              />
            </label>
            <label htmlFor="intervaloDias" className="text-xs font-semibold text-slate-600">
              Intervalo (días)
              <input
                id="intervaloDias"
                name="intervaloDias"
                type="number"
                min="0"
                step="1"
                placeholder="180"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                inputMode="numeric"
              />
            </label>
          </div>
          {state.message && !state.success && (
            <p role="alert" className="mt-4 rounded bg-red-50 p-3 text-xs text-red-800">
              {state.message}
            </p>
          )}
          <SubmitButton
            pendingText="Creando…"
            disabled={isPending || vehicles.length === 0}
            className="mt-5 w-full rounded-md bg-cyan-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Crear plan
          </SubmitButton>
        </>
      )}
    </ActionForm>
  );
}