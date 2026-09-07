import Link from 'next/link';
import { createVehicle } from '../actions';
import { ApiError, fetchVehicles } from '@/lib/api';
import { EmptyState, StatusPill } from '@/components/ui';
import { Notice } from '@/components/notice';
import { PageHeader } from '@/components/page-header';
import { DeviceProvisionForm } from '@/components/device-provision-form';
import { ApiErrorPanel } from '@/components/api-error-panel';
import { SubmitButton } from '@/components/submit-button';

export default async function VehiclesPage({ searchParams }: { searchParams: Promise<{ success?: string; error?: string }> }) {
  const notice = await searchParams;
  let vehicles = null; let error: ApiError | null = null;
  try { vehicles = await fetchVehicles(); } catch (cause) { error = cause as ApiError; }
  return <><PageHeader eyebrow="Directorio operativo" title="Flota" description="Vehículos disponibles, estado operativo y acceso a telemetría." /><Notice {...notice} />
    {error ? <ApiErrorPanel error={error} /> : null}
    <section className="grid gap-6 xl:grid-cols-[1fr_360px]"><div>{vehicles?.length === 0 ? <EmptyState>No hay vehículos. Registre el primero desde el formulario.</EmptyState> : vehicles ? <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white"><table className="w-full text-left text-sm"><thead className="bg-slate-950 text-[10px] uppercase tracking-wider text-slate-400"><tr><th className="p-4">Placa</th><th className="p-4">Vehículo</th><th className="p-4">Odómetro</th><th className="p-4">Estado</th><th className="p-4"></th></tr></thead><tbody className="divide-y divide-slate-100">{vehicles.map((vehicle) => <tr key={vehicle.id}><td className="p-4 font-mono font-bold">{vehicle.placa}</td><td className="p-4">{vehicle.marca} {vehicle.modelo}<span className="block text-xs text-slate-500">{vehicle.tipo} · {vehicle.anio}</span></td><td className="p-4 tabular-nums">{vehicle.odometroActualKm.toLocaleString('es-CO')} km</td><td className="p-4"><StatusPill tone={vehicle.estado === 'DISPONIBLE' ? 'good' : 'warn'}>{vehicle.estado}</StatusPill></td><td className="p-4 text-right"><Link className="font-semibold text-cyan-700 hover:underline" href={`/vehicles/${vehicle.id}`}>Telemetría →</Link></td></tr>)}</tbody></table></div> : null}</div>
      <aside className="grid h-fit gap-6"><form action={createVehicle} className="rounded-lg border border-slate-200 bg-white p-6"><h2 className="font-display text-xl font-semibold">Registrar vehículo</h2><div className="mt-5 grid gap-4">{[['placa','Placa'],['marca','Marca'],['modelo','Modelo'],['tipo','Tipo'],['anio','Año'],['odometroInicialKm','Odómetro inicial']].map(([name,label]) => <label key={name} className="text-xs font-semibold text-slate-600">{label}<input required name={name} type={name === 'anio' || name === 'odometroInicialKm' ? 'number' : 'text'} min="0" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" /></label>)}</div><SubmitButton pendingText="Creando…" className="mt-5 w-full rounded-md bg-cyan-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-50">Crear vehículo</SubmitButton></form><DeviceProvisionForm vehicles={vehicles ?? []} /></aside></section>
  </>;
}
