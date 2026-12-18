'use client';

import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

interface MapProps {
  center?: [number, number];
  zoom?: number;
  markers?: Array<{
    id: string;
    lng: number;
    lat: number;
    label?: string;
  }>;
  className?: string;
}

export function Map({
  center = [-74.0817, 4.6097],
  zoom = 12,
  markers = [],
  className = '',
}: MapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const mapMarkers = useRef<mapboxgl.Marker[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [configurationError, setConfigurationError] = useState<string | null>(null);

  useEffect(() => {
    if (!mapContainer.current) return;

    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN?.trim();
    if (!token) {
      setConfigurationError('El mapa no está disponible porque falta NEXT_PUBLIC_MAPBOX_TOKEN.');
      return;
    }
    if (!token.startsWith('pk.')) {
      setConfigurationError('El token NEXT_PUBLIC_MAPBOX_TOKEN no tiene el formato público esperado (pk.*).');
      return;
    }

    mapboxgl.accessToken = token;

    let instance: mapboxgl.Map;
    try {
      instance = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/streets-v12',
        center,
        zoom,
      });
    } catch (error) {
      setConfigurationError(
        error instanceof Error
          ? `No fue posible inicializar Mapbox: ${error.message}`
          : 'No fue posible inicializar Mapbox en este navegador.',
      );
      return;
    }

    map.current = instance;

    instance.on('load', () => {
      setLoaded(true);
    });

    instance.on('error', (event) => {
      const status = (event.error as { status?: number } | undefined)?.status;
      if (status === 401 || status === 403) {
        setConfigurationError('Mapbox rechazó el token NEXT_PUBLIC_MAPBOX_TOKEN (401/403).');
      }
    });

    return () => {
      mapMarkers.current.forEach((marker) => marker.remove());
      mapMarkers.current = [];
      instance.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    if (!map.current || !loaded) return;

    mapMarkers.current.forEach((marker) => marker.remove());
    mapMarkers.current = markers.map((marker) => {
      const el = document.createElement('div');
      el.className = 'h-5 w-5 cursor-pointer rounded-full border-2 border-white bg-blue-600 shadow';
      el.setAttribute('aria-label', marker.label || marker.id);

      const popupContent = document.createElement('p');
      popupContent.className = 'font-semibold';
      popupContent.textContent = marker.label || marker.id;
      return new mapboxgl.Marker(el)
        .setLngLat([marker.lng, marker.lat])
        .setPopup(new mapboxgl.Popup({ offset: 25 }).setDOMContent(popupContent))
        .addTo(map.current!);
    });
  }, [markers, loaded]);

  useEffect(() => {
    if (!map.current || !loaded) return;
    map.current.easeTo({ center, zoom, duration: 500 });
  }, [center, zoom, loaded]);

  if (configurationError) {
    return <div role="alert" className="flex min-h-[400px] items-center justify-center bg-slate-100 p-6 text-center text-sm text-slate-700">{configurationError}</div>;
  }

  return (
    <div
      ref={mapContainer}
      className={`w-full h-full ${className}`}
      style={{ minHeight: '400px' }}
    />
  );
}
