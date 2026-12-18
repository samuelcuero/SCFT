'use client';

import { useActionState } from 'react';
import { provisionDevice, type DeviceProvisionState } from '@/app/actions';
import type { Vehicle } from '@/lib/api';

const initialState: DeviceProvisionState = {};

export function DeviceProvisionForm({ vehicles }: { vehicles: Vehicle[] }) {
  const [state, action, pending] = useActionState(provisionDevice, initialState);
  return <form action={action} className="panel p-5">
    <h2 className="panel-title">Provisionar dispositivo</h2>
    <p className="mb-4 mt-1 text-[11px] leading-5 text-slate-500">La credencial se muestra una sola vez y nunca se almacena en texto plano.</p>
    <div className="grid gap-3">
      <label className="form-field">Número de serie<input required name="serie" placeholder="Número de serie" /></label>
      <label className="form-field">Vehículo<select required name="vehiculoId" defaultValue=""><option value="" disabled>Seleccione un vehículo</option>{vehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.placa}</option>)}</select></label>
    </div>
    <button disabled={pending || vehicles.length === 0} className="primary-button mt-4 w-full disabled:opacity-50">{pending ? 'Provisionando…' : 'Generar credencial'}</button>
    {state.error ? <p role="alert" className="mt-4 rounded bg-red-50 p-3 text-xs text-red-800">{state.error}</p> : null}
    {state.deviceKey ? <div role="status" className="mt-4 rounded border border-amber-300 bg-amber-50 p-4"><p className="text-xs font-bold text-amber-950">{state.warning}</p><code className="mt-3 block break-all rounded bg-slate-950 p-3 text-xs text-cyan-300">{state.deviceKey}</code><p className="mt-2 text-xs text-amber-900">Cópiela y guárdela ahora. No se puede recuperar después.</p></div> : null}
  </form>;
}
