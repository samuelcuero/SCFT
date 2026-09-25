'use client';

import { useState } from 'react';
import { Plus, Route, Play, X, CheckCircle, Filter } from 'lucide-react';
import type { Trip, Vehicle, Driver } from '@/lib/api';
import { EmptyState, StatusPill } from '@/components/ui';
import { Drawer } from '@/components/drawer';
import { CreateTripForm } from '@/components/trip-form';
import { startTrip, cancelTrip, finishTrip, type ActionResult } from '@/app/actions';
import { ActionForm, useFormAction } from '@/components/form-action';
import { SubmitButton } from '@/components/submit-button';

interface Props {
  trips: Trip[];
  vehicles: Vehicle[];
  drivers: Driver[];
}

const tripStateLabels: Record<string, string> = {
  PROGRAMADO: 'Programado',
  EN_CURSO: 'En curso',
  FINALIZADO: 'Finalizado',
  CANCELADO: 'Cancelado',
};

const tripStateTones: Record<string, 'good' | 'warn' | 'bad' | 'neutral'> = {
  PROGRAMADO: 'neutral',
  EN_CURSO: 'good',
  FINALIZADO: 'good',
  CANCELADO: 'bad',
};

const tripStateIcons: Record<string, React.ReactNode> = {
  PROGRAMADO: <Filter className="h-3.5 w-3.5" />,
  EN_CURSO: <Play className="h-3.5 w-3.5" />,
  FINALIZADO: <CheckCircle className="h-3.5 w-3.5" />,
  CANCELADO: <X className="h-3.5 w-3.5" />,
};

function StartTripForm({ tripId }: { tripId: string }) {
  const { execute, isPending, state } = useFormAction({
    action: startTrip,
    initialState: { success: false, message: '' },
    successMessage: 'Viaje iniciado',
  });

  return (
    <ActionForm
      action={startTrip}
      initialState={{ success: false, message: '' }}
      successMessage="Viaje iniciado"
    >
      {({ execute: _, isPending: _, state }) => (
        <form onSubmit={(e) => { e.preventDefault(); execute(new FormData(e.currentTarget)); }}>
          <input type="hidden" name="tripId" value={tripId} />
          <SubmitButton
            pendingText="Iniciando…"
            disabled={isPending}
            className="rounded bg-emerald-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
          >
            Iniciar
          </SubmitButton>
        </form>
      )}
    </ActionForm>
  );
}

function CancelTripForm({ tripId }: { tripId: string }) {
  return (
    <ActionForm
      action={cancelTrip}
      initialState={{ success: false, message: '' }}
      successMessage="Viaje cancelado"
    >
      {({ execute, isPending }) => (
        <form onSubmit={(e) => { e.preventDefault(); execute(new FormData(e.currentTarget)); }}>
          <input type="hidden" name="tripId" value={tripId} />
          <SubmitButton
            pendingText="Cancelando…"
            disabled={isPending}
            className="rounded border px-3 py-2 text-xs font-bold disabled:opacity-50"
          >
            Cancelar
          </SubmitButton>
        </form>
      )}
    </ActionForm>
  );
}

function FinishTripForm({ tripId, kmInicial }: { tripId: string; kmInicial: number }) {
  return (
    <ActionForm
      action={finishTrip}
      initialState={{ success: false, message: '' }}
      successMessage="Viaje finalizado"
    >
      {({ execute, isPending }) => (
        <form onSubmit={(e) => { e.preventDefault(); execute(new FormData(e.currentTarget)); }} className="flex gap-2">
          <input
            type="hidden"
            name="tripId"
            value={tripId}
          />
          <input
            required
            name="kmFinal"
            type="number"
            step="0.1"
            min={kmInicial}
            placeholder="Km final"
            className="w-28 rounded border px-2 text-xs"
          />
          <SubmitButton
            pendingText="Finalizando…"
            disabled={isPending}
            className="rounded bg-cyan-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
          >
            Finalizar
          </SubmitButton>
        </form>
      )}
    </ActionForm>
  );
}

export function TripList({ trips, vehicles, drivers }: Props) {
  const [createOpen, setCreateOpen] = useState(false);
  const formReady = vehicles.length > 0 && drivers.length > 0;

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-950">Viajes</h2>
        <button
          onClick={() => setCreateOpen(true)}
          disabled={!formReady}
          className="inline-flex items-center gap-2 rounded-md bg-cyan-700 px-4 py-2 text-sm font-bold text-white hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Programar viaje
        </button>
      </div>

      {trips.length === 0 ? (
        <EmptyState>No hay viajes registrados.</EmptyState>
      ) : (
        <div className="space-y-3">
          {trips.map((trip) => (
            <article key={trip.id} className="rounded-lg border bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-xl font-semibold">
                    {trip.origen} <span className="text-slate-400">→</span> {trip.destino}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {trip.vehiculo?.placa ?? trip.vehiculoId} · {trip.conductor?.nombre ?? trip.conductorId}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {tripStateIcons[trip.estado]}
                  <StatusPill tone={tripStateTones[trip.estado]}>
                    {tripStateLabels[trip.estado] ?? trip.estado}
                  </StatusPill>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {trip.estado === 'PROGRAMADO' && (
                  <>
                    <StartTripForm tripId={trip.id} />
                    <CancelTripForm tripId={trip.id} />
                  </>
                )}
                {trip.estado === 'EN_CURSO' && (
                  <FinishTripForm tripId={trip.id} kmInicial={trip.kmInicial ?? 0} />
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <Drawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Programar viaje"
      >
        <CreateTripForm vehicles={vehicles} drivers={drivers} />
      </Drawer>
    </section>
  );
}