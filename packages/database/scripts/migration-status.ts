import 'dotenv/config';
import { Client } from 'pg';
import { loadMigrations } from './migrations';

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const table = await client.query<{ exists: string | null }>("SELECT to_regclass('public.sctf_schema_migrations') AS exists");
    const rows = table.rows[0]?.exists ? (await client.query<{ version: number; checksum: string }>('SELECT version, checksum FROM sctf_schema_migrations')).rows : [];
    const applied = new Map(rows.map((row) => [row.version, row.checksum.trim()]));
    let unhealthy = false;
    for (const migration of await loadMigrations()) {
      const state = !applied.has(migration.version) ? 'PENDING' : applied.get(migration.version) === migration.checksum ? 'APPLIED' : 'CHANGED';
      if (state !== 'APPLIED') unhealthy = true;
      console.log(`${state.padEnd(7)} ${migration.filename}`);
    }
    if (unhealthy) process.exitCode = 1;
  } finally { await client.end(); }
}

main().catch((error: unknown) => {
  console.error(`Could not read migration status: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
