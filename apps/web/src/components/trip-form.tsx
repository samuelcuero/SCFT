'use client';

import { ActionForm } from './form-action';
import { createTrip, type ActionResult } from '@/app/actions';
import { SubmitButton } from './submit-button';
import type { Vehicle, Driver } from '@/lib/api';
import { revalidatePath } from 'next/cache';

interface Props {
  vehicles: Vehicle[];
  drivers: Driver[];
}

const initialState: ActionResult = { success: false, message: '' };

export function CreateTripForm({ vehicles, drivers }: Props) {
  const formReady = vehicles.length > 0 && drivers.length > 0;

  return (
    <ActionForm
      action={createTrip}
      initialState={initialState}
      successMessage="Viaje programado correctamente"
      onSuccess={() => revalidatePath('/trips')}
    >
      {({ execute, isPending, state }) => (
        <>
          <div className="grid gap-4">
            <label htmlFor="vehiculoId" className="text-xs font-semibold text-slate-600">
              Vehículo
              <select
                required
                disabled={!formReady}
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
            <label htmlFor="conductorId" className="text-xs font-semibold text-slate-600">
              Conductor
              <select
                required
                disabled={!formReady}
                id="conductorId"
                name="conductorId"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 disabled:bg-slate-100"
              >
                <option value="">Seleccione</option>
                {drivers.map((driver) => (
                  <option key={driver.id} value={driver.id}>
                    {driver.nombre} — {driver.identificacion}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor="origen" className="text-xs font-semibold text-slate-600">
              Origen
              <input
                required
                id="origen"
                name="origen"
                type="text"
                placeholder="Bogotá, DC"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                autoComplete="off"
              />
            </label>
            <label htmlFor="destino" className="text-xs font-semibold text-slate-600">
              Destino
              <input
                required
                id="destino"
                name="destino"
                type="text"
                placeholder="Medellín, ANT"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                autoComplete="off"
              />
            </label>
            <label htmlFor="kmInicial" className="text-xs font-semibold text-slate-600">
              Km inicial
              <input
                required
                id="kmInicial"
                name="kmInicial"
                type="number"
                min="0"
                step="0.1"
                placeholder="125000"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                inputMode="decimal"
              />
            </label>
            <label htmlFor="fleteBruto" className="text-xs font-semibold text-slate-600">
              Flete bruto (COP)
              <input
                required
                id="fleteBruto"
                name="fleteBruto"
                type="number"
                min="0"
                step="0.01"
                placeholder="0"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                inputMode="decimal"
              />
            </label>
          </div>
          {!formReady && (
            <p className="text-xs text-amber-700">Registre al menos un vehículo y un conductor antes de programar.</p>
          )}
          {state.message && !state.success && (
            <p role="alert" className="mt-4 rounded bg-red-50 p-3 text-xs text-red-800">
              {state.message}
            </p>
          )}
          <SubmitButton
            pendingText="Programando…"
            disabled={isPending || !formReady}
            className="mt-5 w-full rounded-md bg-cyan-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Programar viaje
          </SubmitButton>
        </>
      )}
    </ActionForm>
  );
}