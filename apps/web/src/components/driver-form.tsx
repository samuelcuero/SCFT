'use client';

import { ActionForm } from './form-action';
import { createDriver, type ActionResult } from '@/app/actions';
import { SubmitButton } from './submit-button';
import { revalidatePath } from 'next/cache';

const initialState: ActionResult = { success: false, message: '' };

export function CreateDriverForm() {
  return (
    <ActionForm
      action={createDriver}
      initialState={initialState}
      successMessage="Conductor registrado correctamente"
      onSuccess={() => revalidatePath('/drivers')}
    >
      {({ execute, isPending, state }) => (
        <>
          <div className="grid gap-4">
            <label htmlFor="nombre" className="text-xs font-semibold text-slate-600">
              Nombre
              <input
                required
                id="nombre"
                name="nombre"
                type="text"
                placeholder="Juan Pérez"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                autoComplete="name"
              />
            </label>
            <label htmlFor="identificacion" className="text-xs font-semibold text-slate-600">
              Identificación
              <input
                required
                id="identificacion"
                name="identificacion"
                type="text"
                placeholder="1234567890"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                autoComplete="off"
              />
            </label>
            <label htmlFor="licencia" className="text-xs font-semibold text-slate-600">
              Licencia
              <input
                required
                id="licencia"
                name="licencia"
                type="text"
                placeholder="LIC-12345"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                autoComplete="off"
              />
            </label>
            <label htmlFor="vencimientoLicencia" className="text-xs font-semibold text-slate-600">
              Vencimiento de licencia
              <input
                required
                id="vencimientoLicencia"
                name="vencimientoLicencia"
                type="date"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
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
            Crear conductor
          </SubmitButton>
        </>
      )}
    </ActionForm>
  );
}