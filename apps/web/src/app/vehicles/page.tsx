import Link from 'next/link';
import { ApiError, fetchVehicles } from '@/lib/api';
import { EmptyState, StatusPill } from '@/components/ui';
import { PageHeader } from '@/components/page-header';
import { ApiErrorPanel } from '@/components/api-error-panel';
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