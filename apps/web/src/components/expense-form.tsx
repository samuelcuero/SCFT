'use client';

import { ActionForm } from './form-action';
import { createExpense, type ActionResult } from '@/app/actions';
import { SubmitButton } from './submit-button';
import type { ExpenseCategory } from '@/lib/api';
import { revalidatePath } from 'next/cache';

interface Props {
  tripId: string;
  categories: ExpenseCategory[];
}

const initialState: ActionResult = { success: false, message: '' };

export function CreateExpenseForm({ tripId, categories }: Props) {
  return (
    <ActionForm
      action={createExpense}
      initialState={initialState}
      successMessage="Gasto registrado"
      onSuccess={() => revalidatePath(`/finance?tripId=${tripId}`)}
    >
      {({ execute, isPending, state }) => (
        <>
          <input type="hidden" name="viajeId" value={tripId} />
          <div className="grid gap-3">
            <label htmlFor="categoriaId" className="text-xs font-semibold text-slate-600">
              Categoría
              <select
                required
                disabled={categories.length === 0}
                id="categoriaId"
                name="categoriaId"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 disabled:bg-slate-100"
              >
                <option value="">Seleccione categoría</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.nombre} ({category.tipo === 'VARIABLE' ? 'Variable' : 'Fijo'})
                  </option>
                ))}
              </select>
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
            <label htmlFor="fechaGasto" className="text-xs font-semibold text-slate-600">
              Fecha
              <input
                required
                id="fechaGasto"
                name="fechaGasto"
                type="date"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </label>
            <label htmlFor="descripcion" className="text-xs font-semibold text-slate-600">
              Descripción (opcional)
              <input
                id="descripcion"
                name="descripcion"
                type="text"
                placeholder="Detalles del gasto"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                autoComplete="off"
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
            disabled={isPending || categories.length === 0}
            className="mt-4 w-full rounded-md bg-cyan-700 px-4 py-2 text-sm font-bold text-white hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Guardar gasto
          </SubmitButton>
        </>
      )}
    </ActionForm>
  );
}