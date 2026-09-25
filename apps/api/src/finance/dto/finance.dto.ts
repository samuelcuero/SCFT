import { z } from 'zod';
import { DecimalIdSchema } from '../../common/validation/decimal-id.schema';

export const CreateExpenseSchema = z.object({
  viajeId: DecimalIdSchema,
  categoriaId: DecimalIdSchema,
  valor: z.number().min(0),
  fechaGasto: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  descripcion: z.string().optional(),
  evidenciaUrl: z.string().url().optional(),
});

export type CreateExpenseDto = z.infer<typeof CreateExpenseSchema>;

export const CreateIncomeSchema = z.object({
  viajeId: DecimalIdSchema,
  concepto: z.string().min(1).max(80),
  valor: z.number().min(0),
});

export type CreateIncomeDto = z.infer<typeof CreateIncomeSchema>;

export const CloseTripFinanciallySchema = z.object({
  observaciones: z.string().optional(),
});

export type CloseTripFinanciallyDto = z.infer<typeof CloseTripFinanciallySchema>;
