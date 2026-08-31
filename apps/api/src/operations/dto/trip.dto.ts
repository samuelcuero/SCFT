import { z } from 'zod';

export const CreateTripSchema = z.object({
  vehiculoId: z.string().regex(/^[1-9]\d*$/),
  conductorId: z.string().regex(/^[1-9]\d*$/),
  origen: z.string().min(1).max(200),
  destino: z.string().min(1).max(200),
  fechaInicio: z.string().datetime().optional(),
  fechaFinPrevista: z.string().datetime().optional(),
  kmInicial: z.number().min(0),
  fleteBruto: z.number().min(0).default(0),
});

export type CreateTripDto = z.infer<typeof CreateTripSchema>;

export const UpdateTripSchema = z.object({
  fleteBruto: z.number().min(0).optional(),
});

export type UpdateTripDto = z.infer<typeof UpdateTripSchema>;
