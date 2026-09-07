import { createDriver } from '../actions';
import { ApiError, fetchDrivers } from '@/lib/api';
import { EmptyState } from '@/components/ui';
import { Notice } from '@/components/notice';
import { PageHeader } from '@/components/page-header';
import { ApiErrorPanel } from '@/components/api-error-panel';
import { SubmitButton } from '@/components/submit-button';

export default async function DriversPage({ searchParams }: { searchParams: Promise<{ success?: string; error?: string }> }) {
  const notice = await searchParams; let drivers = null; let error: ApiError | null = null;
  try { drivers = await fetchDrivers(); } catch (cause) { error = cause as ApiError; }
  return <><PageHeader eyebrow="Personal habilitado" title="Conductores" description="Licencias, vigencias y disponibilidad del equipo de operación." /><Notice {...notice} />{error ? <ApiErrorPanel error={error} /> : null}<section className="grid gap-6 xl:grid-cols-[1fr_360px]"><div>{drivers?.length === 0 ? <EmptyState>No hay conductores registrados.</EmptyState> : drivers ? <div className="overflow-hidden rounded-lg border bg-white"><table className="w-full text-left text-sm"><thead className="bg-slate-950 text-[10px] uppercase tracking-wider text-slate-400"><tr><th className="p-4">Nombre</th><th className="p-4">Documento</th><th className="p-4">Licencia</th><th className="p-4">Vence</th></tr></thead><tbody className="divide-y">{drivers.map((driver) => <tr key={driver.id}><td className="p-4 font-semibold">{driver.nombre}</td><td className="p-4 font-mono">{driver.identificacion}</td><td className="p-4">{driver.licencia}</td><td className="p-4">{new Date(driver.vencimientoLicencia).toLocaleDateString('es-CO')}</td></tr>)}</tbody></table></div> : null}</div><form action={createDriver} className="h-fit rounded-lg border bg-white p-6"><h2 className="font-display text-xl font-semibold">Nuevo conductor</h2><div className="mt-5 grid gap-4">{[['nombre','Nombre','text'],['identificacion','Identificación','text'],['licencia','Licencia','text'],['vencimientoLicencia','Vencimiento','date']].map(([name,label,type]) => <label key={name} className="text-xs font-semibold text-slate-600">{label}<input required name={name} type={type} className="mt-1 w-full rounded-md border px-3 py-2 text-sm" /></label>)}</div><SubmitButton pendingText="Creando…" className="mt-5 w-full rounded-md bg-cyan-700 px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">Crear conductor</SubmitButton></form></section></>;
}
