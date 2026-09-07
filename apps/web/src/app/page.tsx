import { Activity, AlertTriangle, Route, Truck } from 'lucide-react';
import { ApiError, fetchAlerts, fetchReadiness, fetchTrips, fetchVehicles } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { StatusPill } from '@/components/ui';
import { ApiErrorPanel } from '@/components/api-error-panel';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [health, vehicles, trips, alerts] = await Promise.allSettled([fetchReadiness(), fetchVehicles(), fetchTrips(), fetchAlerts()]);
  const apiError = health.status === 'rejected' ? health.reason as ApiError : null;
  const metrics = [
    { label: 'Vehículos activos', value: vehicles.status === 'fulfilled' ? vehicles.value.length : '—', icon: Truck },
    { label: 'Viajes en curso', value: trips.status === 'fulfilled' ? trips.value.filter((trip) => trip.estado === 'EN_CURSO').length : '—', icon: Route },
    { label: 'Alertas pendientes', value: alerts.status === 'fulfilled' ? alerts.value.filter((alert) => alert.estado === 'PENDIENTE').length : '—', icon: AlertTriangle },
  ];
  return <>
    <PageHeader eyebrow="Operación en tiempo real" title="Torre de control" description="Estado verificable de la flota, los viajes y los servicios del MVP." actions={<StatusPill tone={health.status === 'fulfilled' ? 'good' : 'bad'}>{health.status === 'fulfilled' ? 'API lista' : 'API no disponible'}</StatusPill>} />
    {apiError ? <ApiErrorPanel error={apiError} /> : null}
    <section className="mt-8 grid gap-px overflow-hidden rounded-lg border border-slate-300 bg-slate-300 md:grid-cols-3">{metrics.map(({ label, value, icon: Icon }) => <article key={label} className="bg-white p-6"><div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500"><span>{label}</span><Icon className="h-4 w-4 text-cyan-700" /></div><p className="mt-6 font-display text-5xl font-semibold tabular-nums">{value}</p></article>)}</section>
    <section className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]"><div className="rounded-lg border border-slate-200 bg-slate-950 p-7 text-white"><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-400">Estado del sistema</p><h2 className="mt-3 font-display text-2xl">{health.status === 'fulfilled' ? 'PostgreSQL operativo' : 'Requiere atención'}</h2><p className="mt-3 max-w-xl text-sm leading-6 text-slate-400">{health.status === 'fulfilled' ? `La API confirmó conexión y ${health.value.appliedMigrations} migraciones SQL exactas.` : 'Ejecute pnpm dev:setup y revise pnpm dev:check antes de iniciar las aplicaciones.'}</p><div className="mt-6 flex items-center gap-2 text-xs text-slate-400"><Activity className="h-4 w-4" /> Redis permanece reservado hasta implementar BullMQ.</div></div><div className="rounded-lg border border-slate-200 bg-white p-7"><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">Siguiente control</p><h2 className="mt-3 font-display text-2xl">Vertical slice</h2><p className="mt-3 text-sm leading-6 text-slate-600">Cree conductor y vehículo, programe el viaje, asocie el dispositivo y valide telemetría.</p></div></section>
  </>;
}
