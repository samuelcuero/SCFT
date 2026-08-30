import { useQuery } from '@tanstack/react-query';
import { fetchVehicles, fetchVehicle, fetchLatestTelemetry } from './api';

export function useVehicles() {
  return useQuery({
    queryKey: ['vehicles'],
    queryFn: fetchVehicles,
  });
}

export function useVehicle(id: string) {
  return useQuery({
    queryKey: ['vehicle', id],
    queryFn: () => fetchVehicle(id),
    enabled: !!id,
  });
}

export function useLatestTelemetry(vehiculoId: string) {
  return useQuery({
    queryKey: ['telemetry', 'latest', vehiculoId],
    queryFn: () => fetchLatestTelemetry(vehiculoId),
    enabled: !!vehiculoId,
    refetchInterval: 30000,
  });
}
