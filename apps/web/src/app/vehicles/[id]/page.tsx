import Link from 'next/link';
import { fetchVehicle, fetchLatestTelemetry } from '@/lib/api';
import { Truck, MapPin, Gauge, Battery, ArrowLeft } from 'lucide-react';
import { MapPanel } from '@/components/map-panel';

export default async function VehicleDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const [vehicleResult, telemetryResult] = await Promise.allSettled([
    fetchVehicle(resolvedParams.id),
    fetchLatestTelemetry(resolvedParams.id),
  ]);
  const vehicle = vehicleResult.status === 'fulfilled' ? vehicleResult.value : null;
  const telemetry = telemetryResult.status === 'fulfilled' ? telemetryResult.value : null;
  const errorMsg = vehicle ? null : 'Vehículo no encontrado o API no disponible';

  if (errorMsg || !vehicle) {
    return (
      <div className="p-8 max-w-4xl mx-auto text-center">
        <h1 className="text-xl font-bold text-red-600">Vehículo no encontrado</h1>
        <Link href="/vehicles" className="text-blue-600 underline mt-4 inline-block">
          Volver a vehículos
        </Link>
      </div>
    );
  }

  const markers = telemetry
    ? [
        {
          id: vehicle.placa,
          lng: telemetry.lng,
          lat: telemetry.lat,
          label: `${vehicle.placa} - ${vehicle.marca} ${vehicle.modelo}`,
        },
      ]
    : [];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="border-b bg-white px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Link href="/vehicles" className="text-slate-500 hover:text-slate-800">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="flex items-center space-x-2">
            <Truck className="h-6 w-6 text-blue-600" />
            <span className="text-xl font-bold tracking-tight">Vehículo {vehicle.placa}</span>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1 p-8 max-w-6xl mx-auto w-full grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Vehicle Info & Telemetry Stats */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-xl border shadow-sm">
            <h2 className="text-lg font-bold mb-4">Información General</h2>
            <div className="space-y-3 text-sm">
              <div>
                <span className="text-slate-500 block">Marca y Modelo</span>
                <span className="font-medium">{vehicle.marca} {vehicle.modelo} ({vehicle.anio})</span>
              </div>
              <div>
                <span className="text-slate-500 block">Tipo</span>
                <span className="font-medium">{vehicle.tipo}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Odómetro Actual</span>
                <span className="font-medium">{vehicle.odometroActualKm} km</span>
              </div>
              <div>
                <span className="text-slate-500 block">Estado Operativo</span>
                <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                  {vehicle.estado}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border shadow-sm">
            <h2 className="text-lg font-bold mb-4 flex items-center">
              <MapPin className="h-5 w-5 text-emerald-600 mr-2" /> Última Posición GPS
            </h2>
            {telemetry ? (
              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-slate-500 block">Latitud / Longitud</span>
                  <span className="font-mono font-medium">{telemetry.lat}, {telemetry.lng}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Estado de señal</span>
                  <span className="font-medium">{telemetry.freshness}</span>
                </div>
                <div className="flex justify-between">
                  <div>
                    <span className="text-slate-500 block">Velocidad</span>
                    <span className="font-medium flex items-center mt-0.5">
                      <Gauge className="h-4 w-4 text-blue-500 mr-1" /> {telemetry.velocidadKmh ?? 0} km/h
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Batería</span>
                    <span className="font-medium flex items-center mt-0.5">
                      <Battery className="h-4 w-4 text-emerald-500 mr-1" /> {telemetry.nivelBateria ?? 'N/A'}%
                    </span>
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 block">Precisión GPS</span>
                  <span className="font-medium">{telemetry.precisionM} metros</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Hora Dispositivo</span>
                  <span className="text-xs text-slate-600">{new Date(telemetry.tDispositivo).toLocaleString()}</span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                Aún no se han recibido paquetes de telemetría de este vehículo.
              </p>
            )}
          </div>
        </div>

        {/* Mapbox Live Position View */}
        <div className="md:col-span-2 bg-white rounded-xl border shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 border-b bg-slate-50 font-semibold flex items-center justify-between">
            <span>Mapa en Tiempo Real</span>
            <span className="text-xs text-slate-500 font-normal">Mapbox GL / TimescaleDB Position</span>
          </div>
          <div className="flex-1 min-h-[400px]">
            {telemetry ? (
              <MapPanel
                center={[telemetry.lng, telemetry.lat]}
                zoom={15}
                markers={markers}
              />
            ) : (
              <div className="w-full h-full bg-slate-100 flex items-center justify-center">
                <div className="text-center p-6 text-slate-500">
                  <MapPin className="h-10 w-10 mx-auto text-slate-300 mb-2" />
                  <p className="font-medium">Sin señal GPS reciente</p>
                  <p className="text-xs text-slate-400 mt-1">Envíe un payload a POST /api/v1/telemetry/positions para ver la posición en el mapa.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
