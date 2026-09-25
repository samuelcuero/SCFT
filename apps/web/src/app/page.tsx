<<<<<<< HEAD
import Link from 'next/link';
import { Activity, AlertTriangle, ArrowRight, CheckCircle, Route, Truck, UserPlus, Wrench } from 'lucide-react';
import { ApiError, fetchAlerts, fetchReadiness, fetchTrips, fetchVehicles } from '@/lib/api';
=======
import { Activity, AlertTriangle, ArrowUpRight, CheckCircle2, Gauge, Route, Truck } from 'lucide-react';
import Link from 'next/link';
import { fetchAlerts, fetchReadiness, fetchTrips, fetchVehicles, toApiError } from '@/lib/api';
>>>>>>> 25ecd98364cc04e0a740d3fdfc84f8bc57ac4060
import { PageHeader } from '@/components/page-header';
import { StatusPill } from '@/components/ui';
import { ApiErrorPanel } from '@/components/api-error-panel';
import { DemoMap, KpiCard, Panel } from '@/components/design-system';

export const dynamic = 'force-dynamic';

<<<<<<< HEAD
const steps = [
  {
    id: 1,
    title: 'Crear conductor',
    description: 'Registre al conductor con su licencia y vigencia',
    href: '/drivers',
    icon: UserPlus,
    color: 'text-cyan-700',
    bgColor: 'bg-cyan-100',
  },
  {
    id: 2,
    title: 'Registrar vehículo',
    description: 'Añada el vehículo con placa, odómetro y tipo',
    href: '/vehicles',
    icon: Truck,
    color: 'text-emerald-700',
    bgColor: 'bg-emerald-100',
  },
  {
    id: 3,
    title: 'Programar viaje',
    description: 'Asigne vehículo y conductor, defina ruta y flete',
    href: '/trips',
    icon: Route,
    color: 'text-amber-700',
    bgColor: 'bg-amber-100',
  },
  {
    id: 4,
    title: 'Validar telemetría',
    description: 'Provisione dispositivo y confirme posición en vivo',
    href: '/vehicles',
    icon: Wrench,
    color: 'text-violet-700',
    bgColor: 'bg-violet-100',
  },
];

export default async function Home() {
  const [health, vehicles, trips, alerts] = await Promise.allSettled([
    fetchReadiness(),
    fetchVehicles(),
    fetchTrips(),
    fetchAlerts(),
  ]);
  const apiError = health.status === 'rejected' ? health.reason as ApiError : null;

  const metrics = [
    {
      label: 'Vehículos activos',
      value: vehicles.status === 'fulfilled' ? vehicles.value.length : '—',
      icon: Truck,
      href: '/vehicles',
      color: 'text-cyan-700',
    },
    {
      label: 'Viajes en curso',
      value:
        trips.status === 'fulfilled'
          ? trips.value.filter((trip) => trip.estado === 'EN_CURSO').length
          : '—',
      icon: Route,
      href: '/trips',
      color: 'text-emerald-700',
    },
    {
      label: 'Alertas pendientes',
      value:
        alerts.status === 'fulfilled'
          ? alerts.value.filter((alert) => alert.estado === 'PENDIENTE').length
          : '—',
      icon: AlertTriangle,
      href: '/maintenance',
      color: 'text-amber-700',
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Operación en tiempo real"
        title="Torre de control"
        description="Estado verificable de la flota, los viajes y los servicios del MVP."
        actions={
          <StatusPill tone={health.status === 'fulfilled' ? 'good' : 'bad'}>
            {health.status === 'fulfilled' ? 'API lista' : 'API no disponible'}
          </StatusPill>
        }
      />
      {apiError ? <ApiErrorPanel error={apiError} /> : null}

      <section className="mt-8 grid gap-4 md:grid-cols-3">
        {metrics.map(({ label, value, icon: Icon, href, color }) => (
          <Link
            key={label}
            href={href}
            className="group rounded-lg border border-slate-200 bg-white p-6 hover:border-cyan-300 hover:shadow-md transition-all duration-200"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {label}
              </span>
              <Icon className={`h-5 w-5 ${color} group-hover:scale-110 transition-transform`} />
            </div>
            <p className="mt-6 font-display text-4xl font-semibold tabular-nums text-slate-950">
              {value}
            </p>
            <div className="mt-4 flex items-center gap-1 text-xs text-slate-400 group-hover:text-cyan-600 transition-colors">
              Ver detalle
              <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>
        ))}
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-lg border border-slate-200 bg-slate-950 p-7 text-white">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-400">
            Estado del sistema
          </p>
          <h2 className="mt-3 font-display text-2xl">
            {health.status === 'fulfilled' ? 'PostgreSQL operativo' : 'Requiere atención'}
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-400">
            {health.status === 'fulfilled'
              ? `La API confirmó conexión y ${health.value.appliedMigrations} migraciones SQL exactas.`
              : 'Ejecute pnpm dev:setup y revise pnpm dev:check antes de iniciar las aplicaciones.'}
          </p>
          <div className="mt-6 flex items-center gap-2 text-xs text-slate-400">
            <Activity className="h-4 w-4" /> Redis permanece reservado hasta implementar BullMQ.
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-7">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
            Siguiente control
          </p>
          <h2 className="mt-3 font-display text-2xl">Vertical slice</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Complete los 4 pasos para validar el flujo completo de la plataforma.
          </p>

          <div className="mt-6 space-y-4">
            {steps.map((step) => (
              <Link
                key={step.id}
                href={step.href}
                className="flex items-center gap-4 rounded-lg border border-slate-200 p-4 hover:border-cyan-300 hover:bg-cyan-50 transition-colors group"
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-lg ${step.bgColor}`}
                >
                  <step.icon className={`h-5 w-5 ${step.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-950 group-hover:text-cyan-700 transition-colors">
                    {step.title}
                  </p>
                  <p className="text-xs text-slate-500">{step.description}</p>
                </div>
                <ArrowRight className="h-5 w-5 text-slate-400 group-hover:text-cyan-600 transition-colors" />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
=======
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
>>>>>>> 25ecd98364cc04e0a740d3fdfc84f8bc57ac4060
