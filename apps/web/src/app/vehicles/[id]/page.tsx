import { notFound } from 'next/navigation';
import { LiveVehicleTelemetry } from '@/components/live-vehicle-telemetry';
import { PageHeader } from '@/components/page-header';
import { ErrorPanel, StatusPill } from '@/components/ui';
import { ApiError, fetchLatestTelemetry, fetchVehicle, toApiError } from '@/lib/api';

export default async function VehicleDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let vehicle;
  try {
    vehicle = await fetchVehicle(id);
  } catch (cause) {
    const error = toApiError(cause, 'No fue posible cargar el vehículo');
    if (error.status === 404) notFound();
    return <><PageHeader eyebrow="Ficha de vehículo" title="Telemetría no disponible" description="No fue posible cargar la información base." /><ErrorPanel message={error.message} correlationId={error.correlationId} /></>;
  }

  let telemetry = null;
  let telemetryError: ApiError | null = null;
  try {
    telemetry = await fetchLatestTelemetry(id);
  } catch (cause) {
    const error = toApiError(cause, 'No fue posible cargar la telemetría');
    if (error.status !== 404) telemetryError = error;
  }

  return <>
    <PageHeader eyebrow={`Vehículo ${vehicle.id}`} title={vehicle.placa} description={`${vehicle.marca} ${vehicle.modelo} · ${vehicle.tipo} · ${vehicle.anio}`} actions={<StatusPill tone={vehicle.estado === 'DISPONIBLE' ? 'good' : 'warn'}>{vehicle.estado}</StatusPill>} />
    {telemetryError ? <ErrorPanel title="Telemetría no disponible" message={telemetryError.message} correlationId={telemetryError.correlationId} /> : null}
    <LiveVehicleTelemetry vehicleId={id} label={`${vehicle.placa} · ${vehicle.marca} ${vehicle.modelo}`} initialTelemetry={telemetry} />
  </>;
}
