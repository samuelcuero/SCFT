import type { Alerta, Mantenimiento, PlanMantenimiento, Vehiculo } from '@prisma/client';

type PlanWithVehicle = PlanMantenimiento & {
  vehiculo?: Pick<Vehiculo, 'id' | 'placa'> & Partial<Pick<Vehiculo, 'marca' | 'modelo'>>;
};
type MaintenanceWithPlan = Mantenimiento & { plan?: Pick<PlanMantenimiento, 'id' | 'nombreTarea'> };

export function mapMaintenancePlan(plan: PlanWithVehicle) {
  return {
    ...plan,
    id: plan.id.toString(),
    vehiculoId: plan.vehiculoId.toString(),
    intervaloKm: plan.intervaloKm?.toNumber() ?? null,
    vehiculo: plan.vehiculo ? { ...plan.vehiculo, id: plan.vehiculo.id.toString() } : undefined,
  };
}

export function mapMaintenance(maintenance: MaintenanceWithPlan) {
  return {
    ...maintenance,
    id: maintenance.id.toString(),
    planId: maintenance.planId.toString(),
    vehiculoId: maintenance.vehiculoId.toString(),
    registradoPor: maintenance.registradoPor.toString(),
    kmAlMomento: maintenance.kmAlMomento.toNumber(),
    plan: maintenance.plan ? { ...maintenance.plan, id: maintenance.plan.id.toString() } : undefined,
  };
}

export function mapAlert(alert: Alerta) {
  return {
    ...alert,
    id: alert.id.toString(),
    entidadId: alert.entidadId.toString(),
    atendidaPor: alert.atendidaPor?.toString() ?? null,
  };
}
