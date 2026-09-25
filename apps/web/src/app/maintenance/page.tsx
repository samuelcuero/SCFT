import { ApiError, fetchAlerts, fetchMaintenancePlans, fetchVehicles } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { ApiErrorPanel } from '@/components/api-error-panel';
import { MaintenanceList } from './maintenance-list';

export default async function MaintenancePage() {
  const [plansResult, alertsResult, vehiclesResult] = await Promise.allSettled([
    fetchMaintenancePlans(),
    fetchAlerts(),
    fetchVehicles(),
  ]);
  const plans = plansResult.status === 'fulfilled' ? plansResult.value : null;
  const alerts = alertsResult.status === 'fulfilled' ? alertsResult.value : null;
  const vehicles = vehiclesResult.status === 'fulfilled' ? vehiclesResult.value : null;

  return (
    <>
      <PageHeader
        eyebrow="Taller preventivo"
        title="Mantenimiento"
        description="Planes por kilometraje o calendario y alertas operativas."
      />
      {plansResult.status === 'rejected' && <ApiErrorPanel error={plansResult.reason as ApiError} />}
      {alertsResult.status === 'rejected' && <ApiErrorPanel error={alertsResult.reason as ApiError} />}
      {vehiclesResult.status === 'rejected' && <ApiErrorPanel error={vehiclesResult.reason as ApiError} />}
      <MaintenanceList
        plans={plans ?? []}
        alerts={alerts ?? []}
        vehicles={vehicles ?? []}
      />
    </>
  );
}