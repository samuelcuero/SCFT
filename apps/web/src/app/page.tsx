import Link from 'next/link';
import { Truck, MapPin, Activity, ShieldCheck } from 'lucide-react';

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b bg-white px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Truck className="h-6 w-6 text-blue-600" />
          <span className="text-xl font-bold tracking-tight">SCTF</span>
          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-medium">MVP Vertical Slice</span>
        </div>
        <nav className="flex items-center space-x-4">
          <Link href="/vehicles" className="text-sm font-medium hover:text-blue-600">
            Vehículos & Telemetría
          </Link>
        </nav>
      </header>

      <main id="main-content" className="flex-1 p-8 max-w-6xl mx-auto w-full">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">Torre de Control SCTF</h1>
          <p className="text-slate-500 mt-1">
            Sistema de Control y Telemetría de Flotas - Primer Vertical Slice (GPS → API → DB → Mapa).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-xl border shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-medium text-slate-500">Gestión de Flota</span>
              <Truck className="h-5 w-5 text-blue-600" />
            </div>
            <p className="text-2xl font-bold">Vehículos Activos</p>
            <p className="text-xs text-slate-400 mt-1">Conectados a base de datos real</p>
            <div className="mt-4">
              <Link href="/vehicles" className="text-sm font-semibold text-blue-600 hover:underline">
                Ver directorio &rarr;
              </Link>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-medium text-slate-500">Telemetría GPS</span>
              <MapPin className="h-5 w-5 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold">Posiciones en Vivo</p>
            <p className="text-xs text-slate-400 mt-1">TimescaleDB hypertables</p>
            <div className="mt-4">
              <span className="text-sm font-semibold text-emerald-600">Activo / Ingesta OK</span>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-medium text-slate-500">Seguridad & Contrato</span>
              <ShieldCheck className="h-5 w-5 text-indigo-600" />
            </div>
            <p className="text-2xl font-bold">Arquitectura MVP</p>
            <p className="text-xs text-slate-400 mt-1">NestJS + Next.js + Prisma</p>
            <div className="mt-4">
              <span className="text-sm font-semibold text-indigo-600">TypeScript Strict</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
