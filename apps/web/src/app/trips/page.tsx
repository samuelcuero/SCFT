<<<<<<< HEAD
import { ApiError, fetchDrivers, fetchTrips, fetchVehicles } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { ApiErrorPanel } from '@/components/api-error-panel';
import { TripList } from './trip-list';
=======
import { cancelTrip, createTrip, finishTrip, startTrip } from '../actions';
import { fetchDrivers, fetchTrips, fetchVehicles, toApiError } from '@/lib/api';
import { EmptyState, StatusPill } from '@/components/ui';
import { Notice } from '@/components/notice';
import { PageHeader } from '@/components/page-header';
import { ApiErrorPanel } from '@/components/api-error-panel';
import { SubmitButton } from '@/components/submit-button';
import { DataTable, FilterTabs, Panel } from '@/components/design-system';
import { CalendarDays, MapPinned, Plus, Truck, UserRound } from 'lucide-react';

const tripFilters = [
  { label: 'Todos', href: '/trips' },
  { label: 'Programados', href: '/trips?estado=PROGRAMADO' },
  { label: 'En ruta', href: '/trips?estado=EN_CURSO' },
  { label: 'Entregados', href: '/trips?estado=FINALIZADO' },
  { label: 'Cancelados', href: '/trips?estado=CANCELADO' },
];
>>>>>>> 25ecd98364cc04e0a740d3fdfc84f8bc57ac4060

export default async function TripsPage({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const query = await searchParams;
<<<<<<< HEAD
  const [tripsResult, vehiclesResult, driversResult] = await Promise.allSettled([
    fetchTrips(query.estado),
    fetchVehicles(),
    fetchDrivers(),
  ]);
  const trips = tripsResult.status === 'fulfilled' ? tripsResult.value : null;
  const vehicles = vehiclesResult.status === 'fulfilled' ? vehiclesResult.value : null;
  const drivers = driversResult.status === 'fulfilled' ? driversResult.value : null;

  return (
    <>
      <PageHeader
        eyebrow="Despacho"
        title="Viajes"
        description="Programe recursos y controle transiciones operativas explícitas."
      />
      {tripsResult.status === 'rejected' && (
        <ApiErrorPanel error={tripsResult.reason as ApiError} />
      )}
      {vehiclesResult.status === 'rejected' && (
        <ApiErrorPanel error={vehiclesResult.reason as ApiError} />
      )}
      {driversResult.status === 'rejected' && (
        <ApiErrorPanel error={driversResult.reason as ApiError} />
      )}
      <TripList
        trips={trips ?? []}
        vehicles={vehicles ?? []}
        drivers={drivers ?? []}
      />
    </>
  );
}
=======
  const [tripsResult, vehiclesResult, driversResult] = await Promise.allSettled([fetchTrips(query.estado), fetchVehicles(), fetchDrivers()]);
  const trips = tripsResult.status === 'fulfilled' ? tripsResult.value : null;
  const vehicles = vehiclesResult.status === 'fulfilled' ? vehiclesResult.value : null;
  const drivers = driversResult.status === 'fulfilled' ? driversResult.value : null;
  const formReady = vehicles !== null && drivers !== null && vehicles.length > 0 && drivers.length > 0;
  const selectedTrip = trips?.find((trip) => trip.estado === 'EN_CURSO') ?? trips?.[0];

  return <>
    <PageHeader eyebrow="Despacho y logística" title="Gestión de viajes" description="Control de despacho, asignación de recursos y seguimiento de rutas." actions={<span className="text-xs text-slate-500">{trips?.length ?? '—'} viajes visibles</span>} />
    <Notice {...query} />
    {tripsResult.status === 'rejected' ? <ApiErrorPanel error={toApiError(tripsResult.reason)} /> : null}
    {vehiclesResult.status === 'rejected' ? <ApiErrorPanel error={toApiError(vehiclesResult.reason)} /> : null}
    {driversResult.status === 'rejected' ? <ApiErrorPanel error={toApiError(driversResult.reason)} /> : null}
    <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
      <FilterTabs items={tripFilters} selected={tripFilters.find((item) => item.href.endsWith(`estado=${query.estado}`))?.href ?? '/trips'} />
      <a className="primary-button" href="#programar-viaje"><Plus size={15} /> Nuevo viaje</a>
    </div>
    <section className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(320px,.72fr)]">
      <Panel title="Despacho de viajes" icon={CalendarDays} action={<span className="text-[10px] font-semibold text-slate-500">Actualización por solicitud</span>}>
        {trips?.length === 0 ? <div className="p-4"><EmptyState>No hay viajes para este filtro.</EmptyState></div> : trips ? <DataTable>
          <thead><tr><th>ID viaje</th><th>Fecha</th><th>Ruta</th><th>Vehículo</th><th>Conductor</th><th>Estado</th><th>Acciones</th></tr></thead>
          <tbody>{trips.map((trip) => <tr key={trip.id}>
            <td className="cell-primary">VJ-{trip.id}</td><td>{trip.fechaInicio ? new Date(trip.fechaInicio).toLocaleDateString('es-CO') : '—'}</td>
            <td className="cell-primary">{trip.origen} <span className="text-slate-400">→</span> {trip.destino}</td>
            <td><span className="inline-flex items-center gap-1.5"><i className="table-dot" />{trip.vehiculo?.placa ?? trip.vehiculoId}</span></td><td>{trip.conductor?.nombre ?? trip.conductorId}</td>
            <td><StatusPill tone={trip.estado === 'EN_CURSO' ? 'info' : trip.estado === 'FINALIZADO' ? 'good' : trip.estado === 'CANCELADO' ? 'bad' : 'neutral'}>{trip.estado === 'EN_CURSO' ? 'En ruta' : trip.estado}</StatusPill></td>
            <td><div className="flex items-center gap-2">{trip.estado === 'PROGRAMADO' ? <><form action={startTrip.bind(null, trip.id)}><SubmitButton pendingText="Iniciando…" className="table-action">Iniciar</SubmitButton></form><form action={cancelTrip.bind(null, trip.id)}><SubmitButton pendingText="Cancelando…" className="table-action muted">Cancelar</SubmitButton></form></> : null}{trip.estado === 'EN_CURSO' ? <form action={finishTrip.bind(null, trip.id)} className="flex items-center gap-1"><input required aria-label="Kilometraje final" name="kmFinal" type="number" step="0.1" min={trip.kmInicial ?? 0} placeholder="Km final" className="table-input" /><SubmitButton pendingText="Cerrando…" className="table-action">Finalizar</SubmitButton></form> : null}</div></td>
          </tr>)}</tbody>
        </DataTable> : <div className="p-4"><EmptyState>Cargando viajes…</EmptyState></div>}
      </Panel>
      <div className="grid gap-5">
        <Panel title="Monitoreo de viaje" icon={MapPinned}>
          {selectedTrip ? <div className="p-4">
            <div className="flex items-start justify-between gap-3"><div><span className="eyebrow-small">VIAJE SELECCIONADO</span><h3 className="mt-1 text-base font-bold">VJ-{selectedTrip.id}</h3></div><StatusPill tone={selectedTrip.estado === 'EN_CURSO' ? 'info' : 'neutral'}>{selectedTrip.estado === 'EN_CURSO' ? 'En ruta' : selectedTrip.estado}</StatusPill></div>
            <div className="route-card mt-4"><div className="route-stop"><i className="route-origin" /><div><strong>{selectedTrip.origen}</strong><small>Origen de despacho</small></div></div><div className="route-line" /><div className="route-stop"><i className="route-destination" /><div><strong>{selectedTrip.destino}</strong><small>Destino registrado</small></div></div></div>
            <div className="resource-list mt-4"><div><Truck size={16} /><span><strong>{selectedTrip.vehiculo?.placa ?? selectedTrip.vehiculoId}</strong><small>Vehículo asignado</small></span></div><div><UserRound size={16} /><span><strong>{selectedTrip.conductor?.nombre ?? selectedTrip.conductorId}</strong><small>Conductor asignado</small></span></div></div>
          </div> : <div className="p-4"><EmptyState>Seleccione o programe un viaje para ver el resumen.</EmptyState></div>}
        </Panel>
        <form id="programar-viaje" action={createTrip} className="panel p-4">
          <div className="mb-4 flex items-center justify-between"><h2 className="panel-title">Programar viaje</h2><Plus size={16} className="text-blue-600" /></div>
          <div className="grid gap-3"><label className="form-field">Vehículo<select required disabled={vehicles === null} name="vehiculoId"><option value="">Seleccione vehículo</option>{vehicles?.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.placa} · {vehicle.marca}</option>)}</select></label>
            <label className="form-field">Conductor<select required disabled={drivers === null} name="conductorId"><option value="">Seleccione conductor</option>{drivers?.map((driver) => <option key={driver.id} value={driver.id}>{driver.nombre}</option>)}</select></label>
            {[['origen','Origen','text'],['destino','Destino','text'],['kmInicial','Km inicial','number'],['fleteBruto','Flete bruto','number']].map(([name,label,type]) => <label className="form-field" key={name}>{label}<input required name={name} type={type} step={type === 'number' ? '0.1' : undefined} min={type === 'number' ? '0' : undefined} /></label>)}
          </div>
          {!formReady && vehicles !== null && drivers !== null ? <p className="mt-3 text-xs text-amber-800">Registre un vehículo y un conductor antes de programar.</p> : null}
          <SubmitButton disabled={!formReady} pendingText="Programando…" className="primary-button mt-4 w-full disabled:cursor-not-allowed disabled:opacity-50">Programar viaje</SubmitButton>
        </form>
      </div>
    </section>
  </>;
}
>>>>>>> 25ecd98364cc04e0a740d3fdfc84f8bc57ac4060
