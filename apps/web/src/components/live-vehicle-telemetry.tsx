'use client';

import { useCallback, useEffect, useState } from 'react';
import { Battery, Gauge, MapPin, Satellite, Zap } from 'lucide-react';
import type { LatestTelemetry } from '@/lib/api';
import { MapPanel } from './map-panel';
import { EmptyState, StatusPill } from './ui';

interface Props {
  vehicleId: string;
  label: string;
  initialTelemetry: LatestTelemetry | null;
}

export function LiveVehicleTelemetry({ vehicleId, label, initialTelemetry }: Props) {
  const [telemetry, setTelemetry] = useState(initialTelemetry);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  const refresh = useCallback(async () => {
    if (document.hidden) return;
    try {
      const response = await fetch(`/api/sctf/telemetry/vehicles/${vehicleId}/latest`, { cache: 'no-store' });
      const payload = await response.json();
      if (response.status === 404) {
        setTelemetry(null);
        setError(null);
        return;
      }
      if (!response.ok) throw new Error(payload?.error?.message || 'No fue posible actualizar la telemetría');
      setTelemetry(payload);
      setLastUpdate(new Date());
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No fue posible actualizar la telemetría');
    }
  }, [vehicleId]);

  useEffect(() => {
    const interval = window.setInterval(refresh, 10_000);
    const onVisibility = () => { if (!document.hidden) void refresh(); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [refresh]);

  if (!telemetry) return <>
    {error ? <p role="alert" className="mb-4 rounded border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">No fue posible actualizar la telemetría: {error}</p> : null}
    <EmptyState>Este vehículo nunca ha reportado una posición válida. La ficha sigue disponible sin telemetría.</EmptyState>
  </>;

  const tone = telemetry.freshness === 'CURRENT' ? 'good' : telemetry.freshness === 'STALE' ? 'warn' : 'bad';
  const nextUpdateIn = lastUpdate ? 10 - Math.floor((Date.now() - lastUpdate.getTime()) / 1000) : 10;

  return (
    <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">Última posición</h2>
          <StatusPill state={telemetry.freshness} />
        </div>
        {error ? (
          <p role="status" className="mt-3 rounded bg-amber-50 p-3 text-xs text-amber-900">
            Última actualización falló: {error}
          </p>
        ) : (
          <p role="status" className="mt-3 rounded bg-emerald-50 p-3 text-xs text-emerald-900 flex items-center gap-2">
            <Zap className="h-3.5 w-3.5" />
            Próxima actualización en {nextUpdateIn}s
          </p>
        )}
        <dl className="mt-6 grid gap-4 text-sm">
          <div className="flex items-start gap-3">
            <Satellite className="h-5 w-5 text-slate-400 mt-0.5 shrink-0" />
            <div>
              <dt className="text-xs uppercase tracking-wider text-slate-500">Adquirida</dt>
              <dd className="mt-1 font-medium">{new Date(telemetry.tDispositivo).toLocaleString('es-CO')}</dd>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MapPin className="h-5 w-5 text-slate-400 mt-0.5 shrink-0" />
            <div>
              <dt className="text-xs uppercase tracking-wider text-slate-500">Recibida</dt>
              <dd className="mt-1 font-medium">{new Date(telemetry.tRecepcion).toLocaleString('es-CO')}</dd>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MapPin className="h-5 w-5 text-cyan-600 mt-0.5 shrink-0" />
            <div>
              <dt className="text-xs uppercase tracking-wider text-slate-500">Coordenadas</dt>
              <dd className="mt-1 font-mono">{telemetry.lat.toFixed(6)}, {telemetry.lng.toFixed(6)}</dd>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Gauge className="h-5 w-5 text-slate-400 mt-0.5 shrink-0" />
            <div>
              <dt className="text-xs uppercase tracking-wider text-slate-500">Precisión</dt>
              <dd className="mt-1 font-medium">{telemetry.precisionM} m</dd>
            </div>
          </div>
          {telemetry.velocidadKmh !== undefined && (
            <div className="flex items-start gap-3">
              <Zap className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">Velocidad</dt>
                <dd className="mt-1 font-medium tabular-nums">{telemetry.velocidadKmh} km/h</dd>
              </div>
            </div>
          )}
          {telemetry.nivelBateria !== undefined && (
            <div className="flex items-start gap-3">
              <Battery className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">Batería</dt>
                <dd className="mt-1 font-medium tabular-nums">{telemetry.nivelBateria}%</dd>
              </div>
            </div>
          )}
        </dl>
        <p className="mt-6 text-xs leading-5 text-slate-500">
          Actualización cada 10 segundos. El sondeo se pausa cuando esta pestaña está oculta.
        </p>
      </section>
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <MapPanel center={[telemetry.lng, telemetry.lat]} zoom={14} markers={[{ id: vehicleId, lng: telemetry.lng, lat: telemetry.lat, label }]} />
      </section>
    </div>
  );
}