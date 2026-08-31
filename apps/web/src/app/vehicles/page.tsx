import Link from 'next/link';
import { fetchVehicles, type Vehicle } from '@/lib/api';
import { Truck, ChevronRight } from 'lucide-react';

export default async function VehiclesPage() {
  let vehicles: Vehicle[] = [];
  let loadError: string | null = null;
  try {
    vehicles = await fetchVehicles();
  } catch {
    loadError = 'No fue posible conectar con la API de SCTF. Verifique que esté iniciada y que MANAGEMENT_API_KEY coincida.';
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b bg-white px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Truck className="h-6 w-6 text-blue-600" />
          <Link href="/" className="text-xl font-bold tracking-tight hover:underline">SCTF</Link>
          <span className="text-slate-400">/</span>
          <span className="text-sm font-semibold text-slate-700">Vehículos</span>
        </div>
      </header>

      <main id="main-content" className="flex-1 p-8 max-w-6xl mx-auto w-full">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Directorio de Vehículos</h1>
        </div>

        {loadError ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-900">{loadError}</div>
        ) : vehicles.length === 0 ? (
          <div className="bg-white p-8 rounded-xl border text-center">
            <p className="text-slate-500">No hay vehículos registrados en la base de datos todavía.</p>
            <p className="text-xs text-slate-400 mt-2">Puedes insertar un vehículo de prueba usando Prisma Studio o la API.</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl border overflow-hidden shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b bg-slate-50 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="p-4">Placa</th>
                  <th className="p-4">Marca / Modelo</th>
                  <th className="p-4">Tipo</th>
                  <th className="p-4">Odómetro (km)</th>
                  <th className="p-4">Estado</th>
                  <th className="p-4 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y text-sm">
                {vehicles.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4 font-bold">{v.placa}</td>
                    <td className="p-4">{v.marca} {v.modelo} ({v.anio})</td>
                    <td className="p-4">{v.tipo}</td>
                    <td className="p-4">{v.odometroActualKm} km</td>
                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                        {v.estado}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <Link
                        href={`/vehicles/${v.id}`}
                        className="inline-flex items-center text-blue-600 hover:text-blue-800 font-medium text-xs bg-blue-50 px-3 py-1.5 rounded-lg"
                      >
                        Ver Telemetría <ChevronRight className="h-3.5 w-3.5 ml-1" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
