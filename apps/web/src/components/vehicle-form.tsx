'use client';

import { ActionForm } from './form-action';
import { createVehicle, type ActionResult } from '@/app/actions';
import { SubmitButton } from './submit-button';
import { revalidatePath } from 'next/cache';

const initialState: ActionResult = { success: false, message: '' };

export function CreateVehicleForm() {
  return (
    <ActionForm
      action={createVehicle}
      initialState={initialState}
      successMessage="Vehículo registrado correctamente"
      onSuccess={() => revalidatePath('/vehicles')}
    >
      {({ execute, isPending, state }) => (
        <>
          <div className="grid gap-4">
            <label htmlFor="placa" className="text-xs font-semibold text-slate-600">
              Placa
              <input
                required
                id="placa"
                name="placa"
                type="text"
                placeholder="ABC-123"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                inputMode="text"
                autoComplete="off"
              />
            </label>
            <label htmlFor="marca" className="text-xs font-semibold text-slate-600">
              Marca
              <input
                required
                id="marca"
                name="marca"
                type="text"
                placeholder="Toyota"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                autoComplete="off"
              />
            </label>
            <label htmlFor="modelo" className="text-xs font-semibold text-slate-600">
              Modelo
              <input
                required
                id="modelo"
                name="modelo"
                type="text"
                placeholder="Hilux"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                autoComplete="off"
              />
            </label>
            <label htmlFor="tipo" className="text-xs font-semibold text-slate-600">
              Tipo
              <input
                required
                id="tipo"
                name="tipo"
                type="text"
                placeholder="Pickup"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                autoComplete="off"
              />
            </label>
            <label htmlFor="anio" className="text-xs font-semibold text-slate-600">
              Año
              <input
                required
                id="anio"
                name="anio"
                type="number"
                min="1900"
                max={new Date().getFullYear() + 1}
                placeholder="2024"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                inputMode="numeric"
              />
            </label>
            <label htmlFor="odometroInicialKm" className="text-xs font-semibold text-slate-600">
              Odómetro inicial (km)
              <input
                id="odometroInicialKm"
                name="odometroInicialKm"
                type="number"
                min="0"
                step="1"
                placeholder="0"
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
            disabled={isPending}
            className="mt-5 w-full rounded-md bg-cyan-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Crear vehículo
          </SubmitButton>
        </>
      )}
    </ActionForm>
  );
}