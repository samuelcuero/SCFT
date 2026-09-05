import 'dotenv/config';
import { Client } from 'pg';
import { loadMigrations } from './migrations';

const LOCK_ID = 8_152_426;

async function connectWithRetry(client: Client, attempts = 20) {
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try { await client.connect(); return; }
    catch (error) {
      if (attempt === attempts) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1_000));
    }
  }
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await connectWithRetry(client);
  try {
    await client.query('SELECT pg_advisory_lock($1)', [LOCK_ID]);
    await client.query(`CREATE TABLE IF NOT EXISTS sctf_schema_migrations (
      version INTEGER PRIMARY KEY, filename TEXT NOT NULL UNIQUE,
      checksum CHAR(64) NOT NULL, applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
    const result = await client.query<{ version: number; checksum: string }>('SELECT version, checksum FROM sctf_schema_migrations');
    const applied = new Map(result.rows.map((row) => [row.version, row.checksum.trim()]));
    for (const migration of await loadMigrations()) {
      const checksum = applied.get(migration.version);
      if (checksum && checksum !== migration.checksum) throw new Error(`Checksum mismatch for ${migration.filename}; applied migrations are immutable`);
      if (checksum) { console.log(`✓ ${migration.filename} already applied`); continue; }
      console.log(`→ Applying ${migration.filename}`);
      await client.query(migration.sql);
      await client.query('INSERT INTO sctf_schema_migrations (version, filename, checksum) VALUES ($1, $2, $3)', [migration.version, migration.filename, migration.checksum]);
      console.log(`✓ Applied ${migration.filename}`);
    }
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [LOCK_ID]).catch(() => undefined);
    await client.end();
  }
}

main().catch((error: unknown) => {
  console.error(`Database migration failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
