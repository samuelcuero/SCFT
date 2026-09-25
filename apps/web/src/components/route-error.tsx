'use client';

export function RouteError({ reset }: { reset: () => void }) {
  return <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-8"><h2 className="font-display text-xl font-semibold text-red-950">La vista no pudo cargarse</h2><p className="mt-2 text-sm text-red-800">Puede reintentar sin perder los datos ya guardados.</p><button type="button" onClick={reset} className="mt-5 rounded bg-red-800 px-4 py-2 text-sm font-bold text-white">Reintentar</button></div>;
}
