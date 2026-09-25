import { z } from 'zod';

const POSTGRES_BIGINT_MAX = 9_223_372_036_854_775_807n;

/** A public decimal identifier that can be stored in a PostgreSQL BIGINT. */
export const DecimalIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/, 'Debe ser un entero decimal positivo')
  .refine((value) => {
    try {
      return BigInt(value) <= POSTGRES_BIGINT_MAX;
    } catch {
      return false;
    }
  }, 'Excede el rango BIGINT permitido');
