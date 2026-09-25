import { Activity, AlertTriangle, ArrowUpRight, CheckCircle2, Gauge, Route, Truck } from 'lucide-react';
import Link from 'next/link';
import { fetchAlerts, fetchReadiness, fetchTrips, fetchVehicles, toApiError } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { StatusPill } from '@/components/ui';
import { ApiErrorPanel } from '@/components/api-error-panel';
import { DemoMap, KpiCard, Panel } from '@/components/design-system';

export const dynamic = 'force-dynamic';

const sampleAlerts = [
  { id: 'SC-01', code: 'SCTF-992', type: 'Exceso de velocidad detectado en corredor principal', place: 'Autopista Medellín–Bogotá · Km 14', tone: 'bad' as const, time: 'Hace 2 min' },
  { id: 'SC-02', code: 'SCTF-647', type: 'Temperatura del motor fuera del rango óptimo', place: 'Vía Puerto Salgar, Cundinamarca', tone: 'warn' as const, time: 'Hace 12 min' },
  { id: 'SC-03', code: 'SCTF-110', type: 'Desvío de ruta autorizada sin reporte previo', place: 'Corredor industrial Yumbo–Cali', tone: 'bad' as const, time: 'Hace 24 min' },
  { id: 'SC-04', code: 'SCTF-054', type: 'Frenada brusca detectada por sensor telemétrico', place: 'Troncal del Caribe, Gaira', tone: 'warn' as const, time: 'Hace 45 min' },
];

export default async function Home() {
  const [health, vehiclesResult, tripsResult, alertsResult] = await Promise.allSettled([fetchReadiness(), fetchVehicles(), fetchTrips(), fetchAlerts()]);
  const vehicles = vehiclesResult.status === 'fulfilled' ? vehiclesResult.value : null;
  const trips = tripsResult.status === 'fulfilled' ? tripsResult.value : null;
  const alerts = alertsResult.status === 'fulfilled' ? alertsResult.value : null;
  const apiError = health.status === 'rejected' ? toApiError(health.reason) : null;
  const activeTrips = trips?.filter((trip) => trip.estado === 'EN_CURSO') ?? [];
  const activeVehicles = new Set(activeTrips.map((trip) => trip.vehiculoId)).size;
  const pendingAlerts = alerts?.filter((alert) => alert.estado === 'PENDIENTE') ?? [];
  const available = vehicles?.filter((vehicle) => vehicle.estado === 'DISPONIBLE').length ?? 0;
  const availability = vehicles?.length ? Math.round((available / vehicles.length) * 100) : null;
  const markerLabels = vehicles?.slice(0, 5).map((vehicle) => vehicle.placa);
  const showSample = alerts?.length === 0;

  return <>
    <PageHeader eyebrow="Operación en tiempo real" title="Torre de control" description="Supervise la flota, los viajes y las alertas operativas desde un solo lugar." actions={<StatusPill tone={health.status === 'fulfilled' ? 'good' : 'bad'}>{health.status === 'fulfilled' ? 'API conectada' : 'API no disponible'}</StatusPill>} />
    {apiError ? <ApiErrorPanel error={apiError} /> : null}
    {vehiclesResult.status === 'rejected' ? <ApiErrorPanel error={toApiError(vehiclesResult.reason)} /> : null}
    {tripsResult.status === 'rejected' ? <ApiErrorPanel error={toApiError(tripsResult.reason)} /> : null}
    {alertsResult.status === 'rejected' ? <ApiErrorPanel error={toApiError(alertsResult.reason)} /> : null}

    <section className="kpi-grid mb-5" aria-label="Indicadores de flota">
      <KpiCard label="Vehículos en ruta" value={vehicles && trips ? activeVehicles : '—'} icon={Truck} note={vehicles ? `${vehicles.length} unidades registradas` : 'Sin datos de flota'} />
      <KpiCard label="Alertas activas" value={alerts ? pendingAlerts.length : '—'} icon={AlertTriangle} note={alerts ? `${alerts.length - pendingAlerts.length} atendidas` : 'Sin datos de alertas'} tone={pendingAlerts.length ? 'warn' : 'good'} />
      <KpiCard label="Disponibilidad flota" value={availability === null ? '—' : `${availability}%`} icon={CheckCircle2} note={vehicles ? `${available} disponibles` : 'Sin datos de flota'} />
      <KpiCard label="Viajes en curso" value={trips ? activeTrips.length : '—'} icon={Route} note={trips ? `${trips.length} viajes en sistema` : 'Sin datos de viajes'} />
    </section>

    <section className="grid gap-5 xl:grid-cols-[minmax(0,1.75fr)_minmax(330px,.8fr)]">
      <Panel title="Cobertura operativa — Colombia" icon={Gauge} action={<div className="flex items-center gap-2"><StatusPill tone="good">Disponible {available}</StatusPill><StatusPill tone="info">En ruta {activeTrips.length}</StatusPill></div>}>
        <DemoMap markers={markerLabels?.length ? markerLabels : undefined} />
      </Panel>
      <Panel title="Centro de alertas" icon={AlertTriangle} action={<StatusPill tone={showSample ? 'neutral' : pendingAlerts.length ? 'bad' : 'good'}>{showSample ? 'Muestra' : alerts ? `${pendingAlerts.length} activas` : '—'}</StatusPill>}>
        <div className="alert-list">
          {showSample ? <div className="sample-banner">Vista de muestra · conecte alertas para ver datos actuales</div> : null}
          {alerts && alerts.length > 0 ? pendingAlerts.slice(0, 5).map((alert) => <article className="alert-row" key={alert.id}>
            <div className="alert-meta"><StatusPill tone="warn">Pendiente</StatusPill><code>{alert.entidadTipo} · {alert.entidadId}</code><time>{new Date(alert.generadaEn).toLocaleDateString('es-CO')}</time></div>
            <p>{alert.tipo}</p><small><Activity size={12} /> Alerta operativa registrada</small>
          </article>) : showSample ? sampleAlerts.map((alert) => <article className="alert-row" key={alert.id}>
            <div className="alert-meta"><StatusPill tone={alert.tone}>{alert.tone === 'bad' ? 'Crítica' : 'Alerta'}</StatusPill><code>{alert.code}</code><time>{alert.time}</time></div>
            <p>{alert.type}</p><small><span className="pin-dot" />{alert.place}</small>
          </article>) : <div className="empty-state m-4">No hay alertas pendientes.</div>}
        </div>
        <Link className="panel-link" href="/maintenance">Ver centro de mantenimiento <ArrowUpRight size={14} /></Link>
      </Panel>
    </section>
    <div className="dashboard-health"><span className={`health-icon ${health.status === 'fulfilled' ? 'good' : 'bad'}`}><Activity size={17} /></span><div><strong>{health.status === 'fulfilled' ? 'Servicios principales operativos' : 'Se requiere atención del sistema'}</strong><small>{health.status === 'fulfilled' ? `Base de datos conectada · ${health.value.appliedMigrations} migraciones aplicadas` : 'Revise la conexión de la API y la configuración local.'}</small></div><StatusPill tone={health.status === 'fulfilled' ? 'good' : 'bad'}>{health.status === 'fulfilled' ? 'Sistema estable' : 'Sin conexión'}</StatusPill></div>
  </>;
}
