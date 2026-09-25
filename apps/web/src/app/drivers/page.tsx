import { ApiError, fetchDrivers } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { ApiErrorPanel } from '@/components/api-error-panel';
import { DriverList } from './driver-list';

export default async function DriversPage() {
  let drivers = null;
  let error: ApiError | null = null;
  try {
    drivers = await fetchDrivers();
  } catch (cause) {
    error = cause as ApiError;
  }
  return (
    <>
      <PageHeader
        eyebrow="Personal habilitado"
        title="Conductores"
        description="Licencias, vigencias y disponibilidad del equipo de operación."
      />
      {error ? <ApiErrorPanel error={error} /> : null}
      <DriverList drivers={drivers ?? []} />
    </>
  );
}