import { z } from 'zod';

export const CreateTripSchema = z.object({
  vehiculoId: z.number().int().positive(),
  conductorId: z.number().int().positive(),
  origen: z.string().min(1).max(200),
  destino: z.string().min(1).max(200),
  fechaInicio: z.string().datetime().optional(),
  fechaFinPrevista: z.string().datetime().optional(),
  kmInicial: z.number().min(0),
  fleteBruto: z.number().min(0).default(0),
});

export type CreateTripDto = z.infer<typeof CreateTripSchema>;

export const UpdateTripSchema = z.object({
  estado: z.enum(['PROGRAMADO', 'EN_CURSO', 'FINALIZADO', 'CANCELADO']).optional(),
  fechaFinReal: z.string().datetime().optional(),
  kmFinal: z.number().min(0).optional(),
  fleteBruto: z.number().min(0).optional(),
});

export type UpdateTripDto = z.infer<typeof UpdateTripSchema>;
