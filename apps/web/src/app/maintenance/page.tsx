import { attendAlert, createMaintenancePlan } from '../actions';
import { ApiError, fetchAlerts, fetchMaintenancePlans, fetchVehicles } from '@/lib/api';
import { EmptyState, StatusPill } from '@/components/ui';
import { Notice } from '@/components/notice';
import { PageHeader } from '@/components/page-header';
import { ApiErrorPanel } from '@/components/api-error-panel';
import { SubmitButton } from '@/components/submit-button';

export default async function MaintenancePage({ searchParams }: { searchParams: Promise<{ success?: string; error?: string }> }) {
  const notice = await searchParams;
  const [plansResult, alertsResult, vehiclesResult] = await Promise.allSettled([fetchMaintenancePlans(), fetchAlerts(), fetchVehicles()]);
  const plans = plansResult.status === 'fulfilled' ? plansResult.value : null;
  const alerts = alertsResult.status === 'fulfilled' ? alertsResult.value : null;
  const vehicles = vehiclesResult.status === 'fulfilled' ? vehiclesResult.value : null;

  return <>
    <PageHeader eyebrow="Taller preventivo" title="Mantenimiento" description="Planes por kilometraje o calendario y alertas operativas." />
    <Notice {...notice} />
    {plansResult.status === 'rejected' ? <ApiErrorPanel error={plansResult.reason as ApiError} /> : null}
    {alertsResult.status === 'rejected' ? <ApiErrorPanel error={alertsResult.reason as ApiError} /> : null}
    {vehiclesResult.status === 'rejected' ? <ApiErrorPanel error={vehiclesResult.reason as ApiError} /> : null}
    <section className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <div><h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">Planes activos</h2>
          {plans?.length === 0 ? <EmptyState>No hay planes configurados.</EmptyState> : null}
          {plans ? <div className="grid gap-3 md:grid-cols-2">{plans.map((plan) => <article key={plan.id} className="rounded-lg border bg-white p-5"><p className="font-semibold">{plan.nombreTarea}</p><p className="mt-2 text-xs text-slate-500">{plan.vehiculo?.placa ?? plan.vehiculoId} · {plan.intervaloKm ? `${plan.intervaloKm} km` : ''} {plan.intervaloDias ? `· ${plan.intervaloDias} días` : ''}</p></article>)}</div> : null}
        </div>
        <div><h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">Alertas</h2>
          {alerts?.length === 0 ? <EmptyState>No hay alertas pendientes.</EmptyState> : null}
          {alerts ? <div className="space-y-2">{alerts.map((alert) => <article key={alert.id} className="flex items-center justify-between rounded-lg border bg-white p-4"><div><p className="font-semibold">{alert.tipo}</p><p className="text-xs text-slate-500">{alert.entidadTipo} #{alert.entidadId}</p></div><div className="flex items-center gap-3"><StatusPill tone={alert.estado === 'PENDIENTE' ? 'warn' : 'good'}>{alert.estado}</StatusPill>{alert.estado === 'PENDIENTE' ? <form action={attendAlert.bind(null, alert.id)}><SubmitButton pendingText="Atendiendo…" className="text-xs font-bold text-cyan-700 disabled:opacity-50">Atender</SubmitButton></form> : null}</div></article>)}</div> : null}
        </div>
      </div>
      <form action={createMaintenancePlan} className="h-fit rounded-lg border bg-white p-6">
        <h2 className="font-display text-xl font-semibold">Nuevo plan</h2>
        <div className="mt-5 grid gap-4"><label className="text-xs font-semibold">Vehículo<select required disabled={vehicles === null} name="vehiculoId" className="mt-1 w-full rounded border px-3 py-2 disabled:bg-slate-100"><option value="">Seleccione</option>{vehicles?.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.placa}</option>)}</select></label><label className="text-xs font-semibold">Tarea<input required name="nombreTarea" className="mt-1 w-full rounded border px-3 py-2" /></label><label className="text-xs font-semibold">Intervalo km<input name="intervaloKm" type="number" min="0" className="mt-1 w-full rounded border px-3 py-2" /></label><label className="text-xs font-semibold">Intervalo días<input name="intervaloDias" type="number" min="0" className="mt-1 w-full rounded border px-3 py-2" /></label></div>
        <SubmitButton disabled={!vehicles?.length} pendingText="Creando…" className="mt-5 w-full rounded bg-cyan-700 px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">Crear plan</SubmitButton>
      </form>
    </section>
  </>;
}
