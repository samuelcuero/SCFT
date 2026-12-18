import { Activity, AlertTriangle, ArrowUpRight, CheckCircle2, MapPin, Route, Truck } from 'lucide-react';
import Link from 'next/link';
import { fetchAlerts, fetchReadiness, fetchTrips, fetchVehicles, toApiError } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { EmptyState, StatusPill } from '@/components/ui';
import { ApiErrorPanel } from '@/components/api-error-panel';
import { KpiCard, Panel } from '@/components/design-system';

export const dynamic = 'force-dynamic';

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

    <section className="grid gap-5 xl:grid-cols-2">
      <Panel title="Seguimiento GPS" icon={MapPin} action={<StatusPill tone="info">Ficha por vehículo</StatusPill>}>
        <div className="p-5"><p className="text-sm text-slate-600">La ubicación GPS y su última actualización se consultan en la ficha técnica de cada vehículo.</p><Link className="panel-link mt-4" href="/vehicles">Abrir flota <ArrowUpRight size={14} /></Link></div>
      </Panel>
      <Panel title="Centro de alertas" icon={AlertTriangle} action={<StatusPill tone={alerts ? pendingAlerts.length ? 'bad' : 'good' : 'neutral'}>{alerts ? `${pendingAlerts.length} activas` : 'Sin conexión'}</StatusPill>}>
        <div className="alert-list">
          {alerts && pendingAlerts.length > 0 ? pendingAlerts.slice(0, 5).map((alert) => <article className="alert-row" key={alert.id}>
            <div className="alert-meta"><StatusPill tone="warn">Pendiente</StatusPill><code>{alert.entidadTipo} · {alert.entidadId}</code><time>{new Date(alert.generadaEn).toLocaleDateString('es-CO')}</time></div>
            <p>{alert.tipo}</p><small><Activity size={12} /> Alerta operativa registrada</small>
          </article>) : alerts ? <EmptyState>No hay alertas pendientes.</EmptyState> : <EmptyState>No fue posible cargar las alertas.</EmptyState>}
        </div>
        <Link className="panel-link" href="/maintenance">Ver centro de mantenimiento <ArrowUpRight size={14} /></Link>
      </Panel>
    </section>
    <div className="dashboard-health"><span className={`health-icon ${health.status === 'fulfilled' ? 'good' : 'bad'}`}><Activity size={17} /></span><div><strong>{health.status === 'fulfilled' ? 'Servicios principales operativos' : 'Se requiere atención del sistema'}</strong><small>{health.status === 'fulfilled' ? `Base de datos conectada · ${health.value.appliedMigrations} migraciones aplicadas` : 'Revise la conexión de la API y la configuración local.'}</small></div><StatusPill tone={health.status === 'fulfilled' ? 'good' : 'bad'}>{health.status === 'fulfilled' ? 'Sistema estable' : 'Sin conexión'}</StatusPill></div>
  </>;
}
