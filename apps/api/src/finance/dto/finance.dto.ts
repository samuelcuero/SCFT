import { z } from 'zod';

export const CreateExpenseSchema = z.object({
  viajeId: z.number().int().positive(),
  categoriaId: z.number().int().positive(),
  valor: z.number().min(0),
  fechaGasto: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  descripcion: z.string().optional(),
  evidenciaUrl: z.string().url().optional(),
});

export type CreateExpenseDto = z.infer<typeof CreateExpenseSchema>;

export const CreateIncomeSchema = z.object({
  viajeId: z.number().int().positive(),
  concepto: z.string().min(1).max(80),
  valor: z.number().min(0),
});

export type CreateIncomeDto = z.infer<typeof CreateIncomeSchema>;

export const CloseTripFinanciallySchema = z.object({
  observaciones: z.string().optional(),
});

export type CloseTripFinanciallyDto = z.infer<typeof CloseTripFinanciallySchema>;
