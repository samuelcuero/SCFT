import Link from 'next/link';

export default function NotFound() {
  return <div className="rounded-lg border border-slate-200 bg-white p-8"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">404</p><h1 className="mt-3 font-display text-2xl font-semibold">Vehículo no encontrado</h1><p className="mt-2 text-sm text-slate-600">El identificador no existe o el registro ya no está disponible.</p><Link href="/vehicles" className="mt-5 inline-block font-semibold text-cyan-700">Volver a la flota →</Link></div>;
}
