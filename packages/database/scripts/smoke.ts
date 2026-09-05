import 'dotenv/config';
import { Client } from 'pg';
import { resolve } from 'node:path';

try { process.loadEnvFile(resolve(process.cwd(), '../../apps/api/.env')); }
catch { /* The explicit missing-variable check below provides the actionable error. */ }

const apiUrl = (process.env.SCTF_API_URL || 'http://localhost:4001/api/v1').replace(/\/$/, '');
const webUrl = (process.env.SCTF_WEB_URL || 'http://localhost:3000').replace(/\/$/, '');

async function expectHttp(url: string, init?: RequestInit) {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`${url} returned HTTP ${response.status}`);
  console.log(`OK HTTP ${response.status} ${url}`);
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
  if (!process.env.MANAGEMENT_API_KEY) throw new Error('MANAGEMENT_API_KEY is required');
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  const migrations = await client.query<{ count: string }>('SELECT count(*)::text AS count FROM sctf_schema_migrations');
  await client.end();
  if (Number(migrations.rows[0]?.count) < 7) throw new Error('Database migrations are incomplete');
  console.log(`OK database (${migrations.rows[0].count} migrations)`);

  await expectHttp(`${apiUrl}/health/ready`);
  await expectHttp(`${apiUrl}/vehicles`, { headers: { Authorization: `Bearer ${process.env.MANAGEMENT_API_KEY}` } });
  for (const path of ['/', '/vehicles', '/drivers', '/trips', '/maintenance', '/finance']) await expectHttp(`${webUrl}${path}`);
}

main().catch((error: unknown) => {
  console.error(`Smoke check failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
