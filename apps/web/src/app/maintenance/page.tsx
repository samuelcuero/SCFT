<<<<<<< HEAD
import { ApiError, fetchAlerts, fetchMaintenancePlans, fetchVehicles } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { ApiErrorPanel } from '@/components/api-error-panel';
import { MaintenanceList } from './maintenance-list';
=======
import { attendAlert, createMaintenancePlan } from '../actions';
import { fetchAlerts, fetchMaintenancePlans, fetchVehicles, toApiError } from '@/lib/api';
import { EmptyState, StatusPill } from '@/components/ui';
import { Notice } from '@/components/notice';
import { PageHeader } from '@/components/page-header';
import { ApiErrorPanel } from '@/components/api-error-panel';
import { SubmitButton } from '@/components/submit-button';
import { DataTable, Panel } from '@/components/design-system';
import { AlertTriangle, CalendarClock, Plus, Wrench } from 'lucide-react';
>>>>>>> 25ecd98364cc04e0a740d3fdfc84f8bc57ac4060

export default async function MaintenancePage() {
  const [plansResult, alertsResult, vehiclesResult] = await Promise.allSettled([
    fetchMaintenancePlans(),
    fetchAlerts(),
    fetchVehicles(),
  ]);
  const plans = plansResult.status === 'fulfilled' ? plansResult.value : null;
  const alerts = alertsResult.status === 'fulfilled' ? alertsResult.value : null;
  const vehicles = vehiclesResult.status === 'fulfilled' ? vehiclesResult.value : null;
  const pendingAlerts = alerts?.filter((alert) => alert.estado === 'PENDIENTE') ?? [];
  const selectedPlan = plans?.[0];
  const selectedVehicle = selectedPlan ? vehicles?.find((vehicle) => vehicle.id === selectedPlan.vehiculoId) : null;

<<<<<<< HEAD
  return (
    <>
      <PageHeader
        eyebrow="Taller preventivo"
        title="Mantenimiento"
        description="Planes por kilometraje o calendario y alertas operativas."
      />
      {plansResult.status === 'rejected' && <ApiErrorPanel error={plansResult.reason as ApiError} />}
      {alertsResult.status === 'rejected' && <ApiErrorPanel error={alertsResult.reason as ApiError} />}
      {vehiclesResult.status === 'rejected' && <ApiErrorPanel error={vehiclesResult.reason as ApiError} />}
      <MaintenanceList
        plans={plans ?? []}
        alerts={alerts ?? []}
        vehicles={vehicles ?? []}
      />
    </>
  );
}
=======
  return <>
    <PageHeader eyebrow="Taller preventivo" title="Gestión de mantenimiento" description="Planes de servicio, alertas de kilometraje y seguimiento de unidades." actions={<a href="#nuevo-plan" className="primary-button"><Plus size={15} /> Nuevo plan</a>} />
    <Notice {...notice} />
    {plansResult.status === 'rejected' ? <ApiErrorPanel error={toApiError(plansResult.reason)} /> : null}
    {alertsResult.status === 'rejected' ? <ApiErrorPanel error={toApiError(alertsResult.reason)} /> : null}
    {vehiclesResult.status === 'rejected' ? <ApiErrorPanel error={toApiError(vehiclesResult.reason)} /> : null}

    <div className="mb-4 flex items-center justify-between"><div className="segmented-tabs"><span className="selected">Vista avanzada</span><span>Vista simplificada</span></div><span className="text-[11px] text-slate-500">{plans?.length ?? '—'} planes activos</span></div>
    <section className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(310px,.72fr)]">
      <Panel title="Planes de mantenimiento" icon={Wrench} action={<StatusPill tone="info">{plans?.length ?? '—'} registrados</StatusPill>}>
        {plans?.length === 0 ? <div className="p-4"><EmptyState>No hay planes configurados.</EmptyState></div> : plans ? <DataTable>
          <thead><tr><th>Plan</th><th>Vehículo</th><th>Tipo</th><th>Intervalo</th><th>Estado</th></tr></thead>
          <tbody>{plans.map((plan) => <tr key={plan.id}>
            <td className="cell-primary">{plan.nombreTarea}</td><td>{plan.vehiculo?.placa ?? plan.vehiculoId}</td><td><StatusPill tone="good">Preventivo</StatusPill></td>
            <td>{[plan.intervaloKm ? `${plan.intervaloKm.toLocaleString('es-CO')} km` : null, plan.intervaloDias ? `${plan.intervaloDias} días` : null].filter(Boolean).join(' · ') || 'Sin intervalo'}</td><td><StatusPill tone={plan.activo ? 'good' : 'neutral'}>{plan.activo ? 'Activo' : 'Inactivo'}</StatusPill></td>
          </tr>)}</tbody>
        </DataTable> : <div className="p-4"><EmptyState>No fue posible cargar los planes.</EmptyState></div>}
      </Panel>

      <Panel title="Detalle del plan" icon={CalendarClock} action={selectedPlan ? <StatusPill tone="good">Activo</StatusPill> : null}>
        {selectedPlan ? <div className="p-5">
          <span className="eyebrow-small">PLAN PREVENTIVO · #{selectedPlan.id}</span><h3 className="mt-2 text-lg font-bold">{selectedPlan.nombreTarea}</h3>
          <dl className="detail-list mt-5"><div><dt>Vehículo</dt><dd>{selectedPlan.vehiculo?.placa ?? selectedPlan.vehiculoId}</dd></div><div><dt>Odómetro actual</dt><dd>{selectedVehicle ? `${selectedVehicle.odometroActualKm.toLocaleString('es-CO')} km` : 'Sin dato'}</dd></div><div><dt>Intervalo por distancia</dt><dd>{selectedPlan.intervaloKm ? `${selectedPlan.intervaloKm.toLocaleString('es-CO')} km` : 'No configurado'}</dd></div><div><dt>Intervalo por tiempo</dt><dd>{selectedPlan.intervaloDias ? `${selectedPlan.intervaloDias} días` : 'No configurado'}</dd></div></dl>
          <div className="reference-progress"><div className="flex items-center justify-between"><strong>Progreso de orden</strong><span>Vista referencial</span></div><div className="progress-track"><i style={{ width: '60%' }} /></div><small>El API actual expone planes, no órdenes ni avance de tareas.</small></div>
        </div> : <div className="p-4"><EmptyState>Los detalles del plan aparecerán al registrar uno.</EmptyState></div>}
      </Panel>
    </section>

    <section className="mt-6">
      <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-bold">Alertas de mantenimiento</h2><StatusPill tone={pendingAlerts.length ? 'warn' : 'good'}>{pendingAlerts.length} pendientes</StatusPill></div>
      {alerts?.length === 0 ? <EmptyState>No hay alertas de mantenimiento.</EmptyState> : null}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{alerts?.map((alert) => <article key={alert.id} className="maintenance-alert">
        <div className="flex items-center justify-between"><strong>{alert.entidadTipo} · {alert.entidadId}</strong><StatusPill tone={alert.estado === 'PENDIENTE' ? 'warn' : 'good'}>{alert.estado}</StatusPill></div>
        <p><AlertTriangle size={14} />{alert.tipo}</p><small>Generada {new Date(alert.generadaEn).toLocaleString('es-CO')}</small>
        {alert.estado === 'PENDIENTE' ? <form action={attendAlert.bind(null, alert.id)}><SubmitButton pendingText="Atendiendo…" className="secondary-button mt-3">Marcar atendida</SubmitButton></form> : null}
      </article>)}</div>
    </section>

    <form id="nuevo-plan" action={createMaintenancePlan} className="panel mt-6 p-5">
      <div className="mb-4 flex items-center gap-2"><span className="section-icon"><Wrench size={16} /></span><div><h2 className="panel-title">Crear plan de mantenimiento</h2><p className="mt-1 text-[11px] text-slate-500">Defina un intervalo por kilometraje, calendario o ambos.</p></div></div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4"><label className="form-field">Vehículo<select required disabled={vehicles === null} name="vehiculoId"><option value="">Seleccione vehículo</option>{vehicles?.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.placa}</option>)}</select></label><label className="form-field">Tarea<input required name="nombreTarea" /></label><label className="form-field">Intervalo km<input name="intervaloKm" type="number" min="0" /></label><label className="form-field">Intervalo días<input name="intervaloDias" type="number" min="0" /></label></div>
      <SubmitButton disabled={!vehicles?.length} pendingText="Creando…" className="primary-button mt-4 disabled:opacity-50"><Plus size={14} /> Crear plan</SubmitButton>
    </form>
  </>;
}
>>>>>>> 25ecd98364cc04e0a740d3fdfc84f8bc57ac4060
