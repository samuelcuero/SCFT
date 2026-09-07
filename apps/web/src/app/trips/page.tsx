import { cancelTrip, createTrip, finishTrip, startTrip } from '../actions';
import { ApiError, fetchDrivers, fetchTrips, fetchVehicles } from '@/lib/api';
import { EmptyState, StatusPill } from '@/components/ui';
import { Notice } from '@/components/notice';
import { PageHeader } from '@/components/page-header';
import { ApiErrorPanel } from '@/components/api-error-panel';
import { SubmitButton } from '@/components/submit-button';

export default async function TripsPage({ searchParams }: { searchParams: Promise<{ success?: string; error?: string; estado?: string }> }) {
  const query = await searchParams;
  const [tripsResult, vehiclesResult, driversResult] = await Promise.allSettled([
    fetchTrips(query.estado), fetchVehicles(), fetchDrivers(),
  ]);
  const trips = tripsResult.status === 'fulfilled' ? tripsResult.value : null;
  const vehicles = vehiclesResult.status === 'fulfilled' ? vehiclesResult.value : null;
  const drivers = driversResult.status === 'fulfilled' ? driversResult.value : null;
  const formReady = vehicles !== null && drivers !== null && vehicles.length > 0 && drivers.length > 0;

  return <>
    <PageHeader eyebrow="Despacho" title="Viajes" description="Programe recursos y controle transiciones operativas explícitas." />
    <Notice {...query} />
    {tripsResult.status === 'rejected' ? <ApiErrorPanel error={tripsResult.reason as ApiError} /> : null}
    {vehiclesResult.status === 'rejected' ? <ApiErrorPanel error={vehiclesResult.reason as ApiError} /> : null}
    {driversResult.status === 'rejected' ? <ApiErrorPanel error={driversResult.reason as ApiError} /> : null}
    <section className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <div>
        {trips?.length === 0 ? <EmptyState>No hay viajes para este filtro.</EmptyState> : null}
        {trips ? <div className="space-y-3">{trips.map((trip) =>
          <article key={trip.id} className="rounded-lg border bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><p className="font-display text-xl font-semibold">{trip.origen} <span className="text-slate-400">→</span> {trip.destino}</p><p className="mt-1 text-xs text-slate-500">{trip.vehiculo?.placa ?? trip.vehiculoId} · {trip.conductor?.nombre ?? trip.conductorId}</p></div>
              <StatusPill tone={trip.estado === 'EN_CURSO' ? 'good' : trip.estado === 'CANCELADO' ? 'bad' : 'neutral'}>{trip.estado}</StatusPill>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {trip.estado === 'PROGRAMADO' ? <>
                <form action={startTrip.bind(null, trip.id)}><SubmitButton pendingText="Iniciando…" className="rounded bg-emerald-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Iniciar</SubmitButton></form>
                <form action={cancelTrip.bind(null, trip.id)}><SubmitButton pendingText="Cancelando…" className="rounded border px-3 py-2 text-xs font-bold disabled:opacity-50">Cancelar</SubmitButton></form>
              </> : null}
              {trip.estado === 'EN_CURSO' ? <form action={finishTrip.bind(null, trip.id)} className="flex gap-2"><input required name="kmFinal" type="number" step="0.1" min={trip.kmInicial ?? 0} placeholder="Km final" className="w-28 rounded border px-2 text-xs" /><SubmitButton pendingText="Finalizando…" className="rounded bg-cyan-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Finalizar</SubmitButton></form> : null}
            </div>
          </article>)}</div> : null}
      </div>
      <form action={createTrip} className="h-fit rounded-lg border bg-white p-6">
        <h2 className="font-display text-xl font-semibold">Programar viaje</h2>
        <div className="mt-5 grid gap-4">
          <label className="text-xs font-semibold">Vehículo<select required disabled={vehicles === null} name="vehiculoId" className="mt-1 w-full rounded border px-3 py-2 disabled:bg-slate-100"><option value="">Seleccione</option>{vehicles?.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.placa}</option>)}</select></label>
          <label className="text-xs font-semibold">Conductor<select required disabled={drivers === null} name="conductorId" className="mt-1 w-full rounded border px-3 py-2 disabled:bg-slate-100"><option value="">Seleccione</option>{drivers?.map((driver) => <option key={driver.id} value={driver.id}>{driver.nombre}</option>)}</select></label>
          {[['origen','Origen'],['destino','Destino'],['kmInicial','Km inicial'],['fleteBruto','Flete bruto']].map(([name,label]) => <label key={name} className="text-xs font-semibold">{label}<input required name={name} type={name.startsWith('km') || name === 'fleteBruto' ? 'number' : 'text'} step="0.1" min="0" className="mt-1 w-full rounded border px-3 py-2" /></label>)}
        </div>
        {!formReady && vehicles !== null && drivers !== null ? <p className="mt-3 text-xs text-amber-700">Registre al menos un vehículo y un conductor antes de programar.</p> : null}
        <SubmitButton disabled={!formReady} pendingText="Programando…" className="mt-5 w-full rounded bg-cyan-700 px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">Programar</SubmitButton>
      </form>
    </section>
  </>;
}
