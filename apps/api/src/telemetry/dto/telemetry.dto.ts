import { z } from 'zod';

export const TelemetryPositionSchema = z.object({
  idMensaje: z.string().min(1).max(64),
  tDispositivo: z.string().datetime(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  precisionM: z.number().min(0).max(10000),
  velocidadKmh: z.number().min(0).max(500).optional(),
  rumbo: z.number().int().min(0).max(360).optional(),
  altitudM: z.number().min(-500).max(10000).optional(),
  movimiento: z.boolean().optional(),
  nivelBateria: z.number().int().min(0).max(100).optional(),
  odometroReportadoKm: z.number().min(0).optional(),
  reportedValid: z.boolean().optional(),
  payloadOriginal: z.record(z.string(), z.unknown()).optional(),
});

export type TelemetryPositionDto = z.infer<typeof TelemetryPositionSchema>;

export const TelemetryBatchSchema = z.object({
  positions: z.array(TelemetryPositionSchema).min(1).max(100),
});

export type TelemetryBatchDto = z.infer<typeof TelemetryBatchSchema>;
