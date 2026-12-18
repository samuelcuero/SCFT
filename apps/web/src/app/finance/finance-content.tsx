'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Banknote, CreditCard, X, CheckCircle, ChevronDown } from 'lucide-react';
import type { Trip, ExpenseCategory, FinancialSummary } from '@/lib/api';
import { EmptyState, StatusPill } from '@/components/ui';
import { CreateIncomeForm } from '@/components/income-form';
import { CreateExpenseForm } from '@/components/expense-form';
import { closeTripFinancially, reopenTripFinancially, type ActionResult } from '@/app/actions';
import { ActionForm } from '@/components/form-action';
import { SubmitButton } from '@/components/submit-button';

interface Props {
  tripId?: string;
  trips: Trip[];
  categories: ExpenseCategory[];
  summary: FinancialSummary | null;
}

const statusLabels: Record<string, string> = {
  PROGRAMADO: 'Programado',
  EN_CURSO: 'En curso',
  FINALIZADO: 'Finalizado',
  CANCELADO: 'Cancelado',
};

const statusTones: Record<string, 'good' | 'warn' | 'bad' | 'neutral'> = {
  PROGRAMADO: 'neutral',
  EN_CURSO: 'good',
  FINALIZADO: 'good',
  CANCELADO: 'bad',
};

function CloseTripForm({ tripId }: { tripId: string }) {
  return (
    <ActionForm
      action={closeTripFinancially}
      initialState={{ success: false, message: '' }}
      successMessage="Viaje cerrado financieramente"
    >
      {({ execute, isPending }) => (
        <form onSubmit={(e) => { e.preventDefault(); execute(new FormData(e.currentTarget)); }} className="flex gap-2">
          <input type="hidden" name="tripId" value={tripId} />
          <input
            name="observaciones"
            placeholder="Observaciones opcionales"
            className="min-w-0 flex-1 rounded border px-3 py-2 text-sm"
          />
          <SubmitButton
            pendingText="Cerrando…"
            disabled={isPending}
            className="rounded bg-amber-900 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
          >
            Cerrar
          </SubmitButton>
        </form>
      )}
    </ActionForm>
  );
}

function ReopenTripForm({ tripId }: { tripId: string }) {
  return (
    <ActionForm
      action={reopenTripFinancially}
      initialState={{ success: false, message: '' }}
      successMessage="Viaje reabierto"
    >
      {({ execute, isPending }) => (
        <form onSubmit={(e) => { e.preventDefault(); execute(new FormData(e.currentTarget)); }} className="flex gap-2">
          <input type="hidden" name="tripId" value={tripId} />
          <input
            required
            name="motivo"
            placeholder="Motivo de reapertura"
            className="min-w-0 flex-1 rounded border px-3 py-2 text-sm"
          />
          <SubmitButton
            pendingText="Reabriendo…"
            disabled={isPending}
            className="rounded border border-amber-900 px-3 py-2 text-xs font-bold text-amber-950 disabled:opacity-50"
          >
            Reabrir
          </SubmitButton>
        </form>
      )}
    </ActionForm>
  );
}

export function FinanceContent({ tripId, trips, categories, summary }: Props) {
  const [selectedTripId, setSelectedTripId] = useState(tripId ?? '');

  const handleTripChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setSelectedTripId(value);
    // Update URL without reload
    const url = new URL(window.location.href);
    if (value) {
      url.searchParams.set('tripId', value);
    } else {
      url.searchParams.delete('tripId');
    }
    window.history.pushState({}, '', url);
  };

  const mutationReady = Boolean(selectedTripId) && categories.length > 0 && trips.length > 0;

  return (
    <>
      <div className="mb-6 flex max-w-md gap-2">
        <select
          value={selectedTripId}
          onChange={handleTripChange}
          disabled={trips.length === 0}
          className="flex-1 rounded border bg-white px-3 py-2 text-sm disabled:bg-slate-100"
        >
          <option value="">Seleccione un viaje</option>
          {trips.map((trip) => (
            <option key={trip.id} value={trip.id}>
              {trip.origen} → {trip.destino} —{' '}
              <StatusPill tone={statusTones[trip.estado]}>{statusLabels[trip.estado]}</StatusPill>
            </option>
          ))}
        </select>
      </div>

      {summary ? (
        <>
          <section className="mb-6 grid gap-px overflow-hidden rounded-lg border bg-slate-300 md:grid-cols-4">
            {([
              ['Ingresos', summary.totalIngresos, Banknote],
              ['Gastos', summary.totalGastos, CreditCard],
              ['Margen', summary.margenNeto, Banknote],
              ['Margen %', `${summary.margenPct.toFixed(1)}%`, Banknote],
            ] as const).map(([label, value, Icon]) => (
              <article key={label} className="bg-white p-5">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <Icon className="h-3.5 w-3.5 text-cyan-700" />
                  {label}
                </div>
                <p className="mt-3 font-display text-2xl font-semibold tabular-nums">
                  {typeof value === 'number' ? value.toLocaleString('es-CO') : value}
                </p>
              </article>
            ))}
          </section>

          <section className="mb-6 grid gap-4 rounded-lg border border-amber-200 bg-amber-50 p-5 md:grid-cols-2">
            <div>
              <h2 className="font-semibold text-amber-950">Cierre financiero</h2>
              <p className="mt-1 text-xs text-amber-900">
                La asignación de costos fijos y aprobación por RBAC aún están planificadas.
              </p>
            </div>
            <div className="grid gap-3">
              <CloseTripForm tripId={selectedTripId!} />
              <ReopenTripForm tripId={selectedTripId!} />
            </div>
          </section>

          <section className="grid gap-6 md:grid-cols-2">
            <div className="rounded-lg border bg-white p-6">
              <div className="flex items-center gap-2 mb-4">
                <Banknote className="h-5 w-5 text-emerald-700" />
                <h2 className="font-display text-xl font-semibold">Registrar ingreso</h2>
              </div>
              <CreateIncomeForm tripId={selectedTripId!} />
            </div>
            <div className="rounded-lg border bg-white p-6">
              <div className="flex items-center gap-2 mb-4">
                <CreditCard className="h-5 w-5 text-cyan-700" />
                <h2 className="font-display text-xl font-semibold">Registrar gasto</h2>
              </div>
              <CreateExpenseForm tripId={selectedTripId!} categories={categories} />
            </div>
          </section>
        </>
      ) : (
        <div className="rounded-lg border bg-white p-10 text-center">
          <p className="text-slate-500 mb-4">
            Seleccione un viaje para ver el resumen financiero y registrar movimientos.
          </p>
          {trips.length === 0 && (
            <p className="text-sm text-slate-400">No hay viajes registrados. Vaya a la sección de Viajes para crear uno.</p>
          )}
        </div>
      )}
    </>
  );
}