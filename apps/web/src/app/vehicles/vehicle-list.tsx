'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, Truck } from 'lucide-react';
import type { Vehicle } from '@/lib/api';
import { EmptyState, StatusPill } from '@/components/ui';
import { Drawer } from '@/components/drawer';
import { CreateVehicleForm } from '@/components/vehicle-form';
import { DeviceProvisionForm } from '@/components/device-provision-form';

interface Props {
  vehicles: Vehicle[];
}

export function VehicleList({ vehicles }: Props) {
  const [createOpen, setCreateOpen] = useState(false);
  const [provisionOpen, setProvisionOpen] = useState(false);

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-950">Vehículos registrados</h2>
        <div className="flex gap-2">
          <button
            onClick={() => setProvisionOpen(true)}
            className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Truck className="h-4 w-4" />
            Provisionar dispositivo
          </button>
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-md bg-cyan-700 px-4 py-2 text-sm font-bold text-white hover:bg-cyan-800"
          >
            <Plus className="h-4 w-4" />
            Registrar vehículo
          </button>
        </div>
      </div>

      {vehicles.length === 0 ? (
        <EmptyState>
          No hay vehículos registrados. Haga clic en "Registrar vehículo" para crear el primero.
        </EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950 text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="p-4" scope="col">Placa</th>
                <th className="p-4" scope="col">Vehículo</th>
                <th className="p-4" scope="col">Odómetro</th>
                <th className="p-4" scope="col">Estado</th>
                <th className="p-4" scope="col"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vehicles.map((vehicle) => (
                <tr key={vehicle.id}>
                  <td className="p-4 font-mono font-bold">{vehicle.placa}</td>
                  <td className="p-4">
                    {vehicle.marca} {vehicle.modelo}
                    <span className="block text-xs text-slate-500">
                      {vehicle.tipo} · {vehicle.anio}
                    </span>
                  </td>
                  <td className="p-4 tabular-nums">
                    {vehicle.odometroActualKm.toLocaleString('es-CO')} km
                  </td>
                  <td className="p-4">
                    <StatusPill
                      tone={vehicle.estado === 'DISPONIBLE' ? 'good' : 'warn'}
                    >
                      {vehicle.estado}
                    </StatusPill>
                  </td>
                  <td className="p-4 text-right">
                    <Link
                      className="font-semibold text-cyan-700 hover:underline"
                      href={`/vehicles/${vehicle.id}`}
                    >
                      Telemetría →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Drawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Registrar vehículo"
      >
        <CreateVehicleForm />
      </Drawer>

      <Drawer
        open={provisionOpen}
        onClose={() => setProvisionOpen(false)}
        title="Provisionar dispositivo"
      >
        <DeviceProvisionForm vehicles={vehicles} />
      </Drawer>
    </section>
  );
}