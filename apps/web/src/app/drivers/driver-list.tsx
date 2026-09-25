'use client';

import { useState } from 'react';
import { Plus, Users } from 'lucide-react';
import type { Driver } from '@/lib/api';
import { EmptyState } from '@/components/ui';
import { Drawer } from '@/components/drawer';
import { CreateDriverForm } from '@/components/driver-form';

interface Props {
  drivers: Driver[];
}

export function DriverList({ drivers }: Props) {
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-950">Conductores registrados</h2>
        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-md bg-cyan-700 px-4 py-2 text-sm font-bold text-white hover:bg-cyan-800"
        >
          <Plus className="h-4 w-4" />
          Nuevo conductor
        </button>
      </div>

      {drivers.length === 0 ? (
        <EmptyState>
          No hay conductores registrados. Haga clic en "Nuevo conductor" para crear el primero.
        </EmptyState>
      ) : (
        <div className="overflow-hidden rounded-lg border bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950 text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="p-4" scope="col">Nombre</th>
                <th className="p-4" scope="col">Documento</th>
                <th className="p-4" scope="col">Licencia</th>
                <th className="p-4" scope="col">Vence</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {drivers.map((driver) => (
                <tr key={driver.id}>
                  <td className="p-4 font-semibold">{driver.nombre}</td>
                  <td className="p-4 font-mono">{driver.identificacion}</td>
                  <td className="p-4">{driver.licencia}</td>
                  <td className="p-4">
                    {new Date(driver.vencimientoLicencia).toLocaleDateString('es-CO')}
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
        title="Nuevo conductor"
      >
        <CreateDriverForm />
      </Drawer>
    </section>
  );
}