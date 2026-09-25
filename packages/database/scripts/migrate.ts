import 'dotenv/config';
import { resolve } from 'node:path';
import { applyMigrations } from '../src/migration-runner';

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
  await applyMigrations(process.env.DATABASE_URL, resolve(process.cwd(), 'migrations'));
}

main().catch((error: unknown) => {
  console.error(`Database migration failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
