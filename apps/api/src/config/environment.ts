import { z } from 'zod';

const EnvironmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().url().startsWith('postgresql://'),
  MANAGEMENT_API_KEY: z.string().min(16),
  PORT: z.coerce.number().int().min(1).max(65_535).default(4001),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  REDIS_URL: z.string().url().optional(),
});

export type Environment = z.infer<typeof EnvironmentSchema>;

export function validateEnvironment(input: Record<string, unknown>) {
  const result = EnvironmentSchema.safeParse(input);
  if (!result.success) {
    const names = result.error.issues.map((issue) => issue.path.join('.')).join(', ');
    throw new Error(`Invalid or missing environment variables: ${names}`);
  }
  return result.data;
}
