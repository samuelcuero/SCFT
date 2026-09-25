import { z } from 'zod';

const EnvironmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().url().startsWith('postgresql://'),
  MANAGEMENT_API_KEY: z.string().min(16),
  LOCAL_ACTOR_EMAIL: z.string().email().default('admin@sctf.local'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(4001),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  PUBLIC_API_URL: z.string().url().default('http://localhost:4001/api/v1'),
  TELEMETRY_INTERVAL_SECONDS: z.coerce.number().int().min(10).max(3600).default(30),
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
