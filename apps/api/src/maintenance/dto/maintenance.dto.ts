import { z } from 'zod';
import { DecimalIdSchema } from '../../common/validation/decimal-id.schema';

export const CreateMaintenancePlanSchema = z.object({
  vehiculoId: DecimalIdSchema,
  nombreTarea: z.string().min(1).max(120),
  intervaloKm: z.number().min(0).optional(),
  intervaloDias: z.number().int().min(0).optional(),
  umbralAlertaPct: z.number().int().min(0).max(100).default(80),
});

export type CreateMaintenancePlanDto = z.infer<typeof CreateMaintenancePlanSchema>;

export const RegisterMaintenanceSchema = z.object({
  planId: DecimalIdSchema,
  vehiculoId: DecimalIdSchema,
  kmAlMomento: z.number().min(0),
  tipo: z.string().max(50).optional(),
  observaciones: z.string().optional(),
});

export type RegisterMaintenanceDto = z.infer<typeof RegisterMaintenanceSchema>;
