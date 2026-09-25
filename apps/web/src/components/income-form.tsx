'use client';

import { ActionForm } from './form-action';
import { createIncome, type ActionResult } from '@/app/actions';
import { SubmitButton } from './submit-button';
import { revalidatePath } from 'next/cache';

interface Props {
  tripId: string;
}

const initialState: ActionResult = { success: false, message: '' };

export function CreateIncomeForm({ tripId }: Props) {
  return (
    <ActionForm
      action={createIncome}
      initialState={initialState}
      successMessage="Ingreso registrado"
      onSuccess={() => revalidatePath(`/finance?tripId=${tripId}`)}
    >
      {({ execute, isPending, state }) => (
        <>
          <input type="hidden" name="viajeId" value={tripId} />
          <div className="grid gap-3">
            <label htmlFor="concepto" className="text-xs font-semibold text-slate-600">
              Concepto
              <input
                required
                id="concepto"
                name="concepto"
                type="text"
                placeholder="Flete principal"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                autoComplete="off"
              />
            </label>
            <label htmlFor="valor" className="text-xs font-semibold text-slate-600">
              Valor (COP)
              <input
                required
                id="valor"
                name="valor"
                type="number"
                min="0"
                step="0.01"
                placeholder="0"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                inputMode="decimal"
              />
            </label>
          </div>
          {state.message && !state.success && (
            <p role="alert" className="mt-3 rounded bg-red-50 p-3 text-xs text-red-800">
              {state.message}
            </p>
          )}
          <SubmitButton
            pendingText="Guardando…"
            disabled={isPending}
            className="mt-4 w-full rounded-md bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Guardar ingreso
          </SubmitButton>
        </>
      )}
    </ActionForm>
  );
}