'use client';

import dynamic from 'next/dynamic';

const Map = dynamic(() => import('./map').then((module) => module.Map), {
  ssr: false,
  loading: () => <div role="status" className="flex min-h-[400px] items-center justify-center bg-slate-100 text-sm text-slate-600">Cargando mapa…</div>,
});

interface MapPanelProps {
  center: [number, number];
  zoom: number;
  markers: Array<{ id: string; lng: number; lat: number; label?: string }>;
}

export function MapPanel(props: MapPanelProps) {
  return <Map {...props} />;
}
