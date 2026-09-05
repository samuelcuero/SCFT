'use client';

import { useActionState } from 'react';
import { provisionDevice, type DeviceProvisionState } from '@/app/actions';
import type { Vehicle } from '@/lib/api';

const initialState: DeviceProvisionState = {};

export function DeviceProvisionForm({ vehicles }: { vehicles: Vehicle[] }) {
  const [state, action, pending] = useActionState(provisionDevice, initialState);
  return <form action={action} className="rounded-lg border border-slate-200 bg-white p-6">
    <h2 className="font-display text-xl font-semibold">Provisionar dispositivo</h2>
    <p className="mt-2 text-xs leading-5 text-slate-500">La credencial se muestra una sola vez y nunca se almacena en texto plano.</p>
    <div className="mt-4 grid gap-3">
      <input required name="serie" placeholder="Número de serie" className="rounded border border-slate-300 px-3 py-2 text-sm" />
      <select name="vehiculoId" className="rounded border border-slate-300 px-3 py-2 text-sm"><option value="">Sin asociación inicial</option>{vehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.placa}</option>)}</select>
    </div>
    <button disabled={pending} className="mt-4 w-full rounded bg-slate-950 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{pending ? 'Provisionando…' : 'Generar credencial'}</button>
    {state.error ? <p role="alert" className="mt-4 rounded bg-red-50 p-3 text-xs text-red-800">{state.error}</p> : null}
    {state.deviceKey ? <div role="status" className="mt-4 rounded border border-amber-300 bg-amber-50 p-4"><p className="text-xs font-bold text-amber-950">{state.warning}</p><code className="mt-3 block break-all rounded bg-slate-950 p-3 text-xs text-cyan-300">{state.deviceKey}</code><p className="mt-2 text-xs text-amber-900">Cópiela y guárdela ahora. No se puede recuperar después.</p></div> : null}
  </form>;
}
