import Link from 'next/link';
<<<<<<< HEAD
import { ApiError, fetchVehicles } from '@/lib/api';
=======
import { createVehicle } from '../actions';
import { ApiError, fetchVehicles, toApiError } from '@/lib/api';
>>>>>>> 25ecd98364cc04e0a740d3fdfc84f8bc57ac4060
import { EmptyState, StatusPill } from '@/components/ui';
import { PageHeader } from '@/components/page-header';
import { ApiErrorPanel } from '@/components/api-error-panel';
<<<<<<< HEAD
import { VehicleList } from './vehicle-list';

export default async function VehiclesPage() {
  let vehicles = null;
  let error: ApiError | null = null;
  try {
    vehicles = await fetchVehicles();
  } catch (cause) {
    error = cause as ApiError;
  }
  return (
    <>
      <PageHeader
        eyebrow="Directorio operativo"
        title="Flota"
        description="Vehículos disponibles, estado operativo y acceso a telemetría."
      />
      {error ? <ApiErrorPanel error={error} /> : null}
      <VehicleList vehicles={vehicles ?? []} />
    </>
  );
}
=======
import { SubmitButton } from '@/components/submit-button';
import { DataTable } from '@/components/design-system';
import { ArrowUpRight, FileCheck2, Gauge, Plus, Truck } from 'lucide-react';

function VehicleArtwork({ state }: { state: string }) {
  return <div className={`vehicle-artwork ${state === 'EN_RUTA' ? 'on-road' : ''}`} aria-hidden="true">
    <span className="art-sun" /><span className="art-horizon" />
    <svg viewBox="0 0 380 150" role="presentation"><path className="truck-trailer" d="M82 44h155v69H82z"/><path className="truck-cab" d="M237 65h48l31 32v16h-79z"/><path className="truck-window" d="M250 72h29l21 23h-50z"/><path className="truck-base" d="M69 111h251v10H69z"/><circle cx="124" cy="122" r="17"/><circle cx="124" cy="122" r="7"/><circle cx="275" cy="122" r="17"/><circle cx="275" cy="122" r="7"/><path className="truck-light" d="M309 101h7v7h-7z"/></svg>
    <span className="art-plate">SCTF · FLEET</span>
  </div>;
}

function vehicleTone(state: string) {
  if (state === 'DISPONIBLE') return 'good' as const;
  if (state === 'EN_RUTA') return 'info' as const;
  if (state === 'FUERA_SERVICIO') return 'bad' as const;
  return 'warn' as const;
}

export default async function VehiclesPage({ searchParams }: { searchParams: Promise<{ success?: string; error?: string }> }) {
  const notice = await searchParams;
  let vehicles = null;
  let error: ApiError | null = null;
  try { vehicles = await fetchVehicles(); } catch (cause) { error = toApiError(cause); }
  const available = vehicles?.filter((vehicle) => vehicle.estado === 'DISPONIBLE').length ?? 0;
  return <>
    <PageHeader eyebrow="Directorio técnico" title="Gestión de flota" description="Vehículos registrados, estado operativo y acceso a telemetría." actions={<a href="#nuevo-vehiculo" className="primary-button"><Plus size={15} /> Registrar vehículo</a>} />
    <Notice {...notice} />
    {error ? <ApiErrorPanel error={error} /> : null}
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-4">
      <div className="filter-tabs"><span className="filter-tab is-selected">Todos{vehicles ? ` (${vehicles.length})` : ''}</span><span className="filter-tab">Disponibles{vehicles ? ` (${available})` : ''}</span><span className="filter-tab">En ruta{vehicles ? ` (${vehicles.filter((vehicle) => vehicle.estado === 'EN_RUTA').length})` : ''}</span><span className="filter-tab">En taller</span></div>
      <div className="flex items-center gap-2 text-[11px] text-slate-500"><FileCheck2 size={14} /> Estado operativo basado en API</div>
    </div>
    {vehicles?.length === 0 ? <EmptyState>No hay vehículos registrados. Cree el primero con el formulario inferior.</EmptyState> : null}
    {vehicles?.length ? <section className="vehicle-grid" aria-label="Vehículos">
      {vehicles.map((vehicle) => <article key={vehicle.id} className="vehicle-card">
        <VehicleArtwork state={vehicle.estado} />
        <div className="vehicle-card-content">
          <div className="flex items-center justify-between gap-2"><span className="vehicle-plate">{vehicle.placa}</span><StatusPill tone={vehicleTone(vehicle.estado)}>{vehicle.estado.replaceAll('_', ' ')}</StatusPill></div>
          <p className="mt-3 text-[10px] font-semibold uppercase tracking-[.08em] text-slate-500">{vehicle.tipo}</p><h2 className="mt-1 text-[15px] font-bold tracking-tight">{vehicle.marca} {vehicle.modelo}</h2>
          <div className="vehicle-facts"><div><span>Odómetro</span><strong><Gauge size={13} />{vehicle.odometroActualKm.toLocaleString('es-CO')} km</strong></div><div><span>Año modelo</span><strong>{vehicle.anio ?? '—'}</strong></div></div>
          <div className="vehicle-docs"><span>Documentación</span><div><StatusPill tone="neutral">SOAT · Sin dato</StatusPill><StatusPill tone="neutral">Tecno · Sin dato</StatusPill></div></div>
          <Link className="vehicle-detail-link" href={`/vehicles/${vehicle.id}`}>Ver ficha técnica <ArrowUpRight size={14} /></Link>
        </div>
      </article>)}
    </section> : null}

    <section className="mt-7 grid items-start gap-5 xl:grid-cols-2">
      <form id="nuevo-vehiculo" action={createVehicle} className="panel p-5">
        <div className="mb-4 flex items-center gap-2"><span className="section-icon"><Truck size={17} /></span><div><h2 className="panel-title">Registrar vehículo</h2><p className="mt-1 text-[11px] text-slate-500">Agregue una unidad al directorio de flota.</p></div></div>
        <div className="grid gap-3 sm:grid-cols-2">{[['placa','Placa','text'],['marca','Marca','text'],['modelo','Modelo','text'],['tipo','Tipo','text'],['anio','Año','number'],['odometroInicialKm','Odómetro inicial (km)','number']].map(([name,label,type]) => <label key={name} className="form-field">{label}<input required name={name} type={type} min={type === 'number' ? '0' : undefined} /></label>)}</div>
        <SubmitButton pendingText="Creando…" className="primary-button mt-4"><Plus size={14} /> Crear vehículo</SubmitButton>
      </form>
      <DeviceProvisionForm vehicles={vehicles ?? []} />
    </section>
  </>;
}
>>>>>>> 25ecd98364cc04e0a740d3fdfc84f8bc57ac4060
