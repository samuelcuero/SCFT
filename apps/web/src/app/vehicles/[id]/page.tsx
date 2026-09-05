import { notFound } from 'next/navigation';
import { LiveVehicleTelemetry } from '@/components/live-vehicle-telemetry';
import { PageHeader } from '@/components/page-header';
import { ErrorPanel, StatusPill } from '@/components/ui';
import { ApiError, fetchLatestTelemetry, fetchVehicle } from '@/lib/api';

export default async function VehicleDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let vehicle;
  try {
    vehicle = await fetchVehicle(id);
  } catch (cause) {
    const error = cause as ApiError;
    if (error.status === 404) notFound();
    return <><PageHeader eyebrow="Ficha de vehículo" title="Telemetría no disponible" description="No fue posible cargar la información base." /><ErrorPanel message={error.message} correlationId={error.correlationId} /></>;
  }

  const telemetry = await fetchLatestTelemetry(id).catch((cause) => {
    if (cause instanceof ApiError && cause.status === 404) return null;
    return null;
  });

  return <>
    <PageHeader eyebrow={`Vehículo ${vehicle.id}`} title={vehicle.placa} description={`${vehicle.marca} ${vehicle.modelo} · ${vehicle.tipo} · ${vehicle.anio}`} actions={<StatusPill tone={vehicle.estado === 'DISPONIBLE' ? 'good' : 'warn'}>{vehicle.estado}</StatusPill>} />
    <LiveVehicleTelemetry vehicleId={id} label={`${vehicle.placa} · ${vehicle.marca} ${vehicle.modelo}`} initialTelemetry={telemetry} />
  </>;
}
