import { ApiError, fetchDrivers, fetchTrips, fetchVehicles } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { ApiErrorPanel } from '@/components/api-error-panel';
import { TripList } from './trip-list';

export default async function TripsPage({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const query = await searchParams;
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