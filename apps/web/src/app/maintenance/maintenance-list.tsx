'use client';

import { useState } from 'react';
import { Plus, Wrench, AlertCircle, CheckCircle } from 'lucide-react';
import type { MaintenancePlan, Alert, Vehicle } from '@/lib/api';
import { EmptyState, StatusPill } from '@/components/ui';
import { Drawer } from '@/components/drawer';
import { CreateMaintenancePlanForm } from '@/components/maintenance-form';
import { attendAlert, type ActionResult } from '@/app/actions';
import { ActionForm } from '@/components/form-action';
import { SubmitButton } from '@/components/submit-button';

interface Props {
  plans: MaintenancePlan[];
  alerts: Alert[];
  vehicles: Vehicle[];
}

const alertTypeLabels: Record<string, string> = {
  MANT_PROXIMO: 'Mantenimiento próximo',
  MANT_VENCIDO: 'Mantenimiento vencido',
  SIN_COMUNICACION: 'Sin comunicación',
  TELEMETRIA_INVALIDA: 'Telemetría inválida',
};

const alertStateLabels: Record<string, string> = {
  PENDIENTE: 'Pendiente',
  ATENDIDA: 'Atendida',
  DESCARTADA: 'Descartada',
};

function AttendAlertForm({ alertId }: { alertId: string }) {
  return (
    <ActionForm
      action={attendAlert}
      initialState={{ success: false, message: '' }}
      successMessage="Alerta atendida"
    >
      {({ execute, isPending }) => (
        <form onSubmit={(e) => { e.preventDefault(); execute(new FormData(e.currentTarget)); }}>
          <input type="hidden" name="alertId" value={alertId} />
          <SubmitButton
            pendingText="Atendiendo…"
            disabled={isPending}
            className="text-xs font-bold text-cyan-700 disabled:opacity-50 hover:text-cyan-900"
          >
            Atender
          </SubmitButton>
        </form>
      )}
    </ActionForm>
  );
}

export function MaintenanceList({ plans, alerts, vehicles }: Props) {
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-950">Planes de mantenimiento</h2>
        <button
          onClick={() => setCreateOpen(true)}
          disabled={vehicles.length === 0}
          className="inline-flex items-center gap-2 rounded-md bg-cyan-700 px-4 py-2 text-sm font-bold text-white hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Nuevo plan
        </button>
      </div>

      {plans.length === 0 ? (
        <EmptyState>No hay planes configurados. Haga clic en "Nuevo plan" para crear el primero.</EmptyState>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {plans.map((plan) => (
            <article key={plan.id} className="rounded-lg border bg-white p-5">
              <div className="flex items-center gap-2 mb-2">
                <Wrench className="h-4 w-4 text-cyan-700" />
                <p className="font-semibold">{plan.nombreTarea}</p>
              </div>
              <p className="text-xs text-slate-500">
                {plan.vehiculo?.placa ?? plan.vehiculoId} ·{' '}
                {plan.intervaloKm ? `${plan.intervaloKm} km` : ''}
                {plan.intervaloDias ? ` · ${plan.intervaloDias} días` : ''}
              </p>
            </article>
          ))}
        </div>
      )}

      <div className="pt-6 border-t border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-950">Alertas</h2>
        </div>

        {alerts.length === 0 ? (
          <EmptyState>No hay alertas pendientes.</EmptyState>
        ) : (
          <div className="space-y-2">
            {alerts.map((alert) => (
              <article key={alert.id} className="flex items-center justify-between rounded-lg border bg-white p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-amber-600" />
                    <p className="font-semibold">{alertTypeLabels[alert.tipo] ?? alert.tipo}</p>
                  </div>
                  <p className="text-xs text-slate-500">
                    {alert.entidadTipo} #{alert.entidadId}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusPill
                    tone={alert.estado === 'PENDIENTE' ? 'warn' : 'good'}
                  >
                    {alertStateLabels[alert.estado] ?? alert.estado}
                  </StatusPill>
                  {alert.estado === 'PENDIENTE' && <AttendAlertForm alertId={alert.id} />}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <Drawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Nuevo plan de mantenimiento"
      >
        <CreateMaintenancePlanForm vehicles={vehicles} />
      </Drawer>
    </section>
  );
}