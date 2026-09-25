import Link from 'next/link';
import { Activity, AlertTriangle, ArrowRight, CheckCircle, Route, Truck, UserPlus, Wrench } from 'lucide-react';
import { ApiError, fetchAlerts, fetchReadiness, fetchTrips, fetchVehicles } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { StatusPill } from '@/components/ui';
import { ApiErrorPanel } from '@/components/api-error-panel';

export const dynamic = 'force-dynamic';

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