import { z } from 'zod';

export const CreateMaintenancePlanSchema = z.object({
  vehiculoId: z.string().regex(/^[1-9]\d*$/),
  nombreTarea: z.string().min(1).max(120),
  intervaloKm: z.number().min(0).optional(),
  intervaloDias: z.number().int().min(0).optional(),
  umbralAlertaPct: z.number().int().min(0).max(100).default(80),
});

export type CreateMaintenancePlanDto = z.infer<typeof CreateMaintenancePlanSchema>;

export const RegisterMaintenanceSchema = z.object({
  planId: z.string().regex(/^[1-9]\d*$/),
  vehiculoId: z.string().regex(/^[1-9]\d*$/),
  kmAlMomento: z.number().min(0),
  tipo: z.string().max(50).optional(),
  observaciones: z.string().optional(),
});

export type RegisterMaintenanceDto = z.infer<typeof RegisterMaintenanceSchema>;
