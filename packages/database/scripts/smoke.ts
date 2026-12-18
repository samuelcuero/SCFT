import 'dotenv/config';
import { Client } from 'pg';
import { resolve } from 'node:path';
import { compareMigrations, loadMigrations } from '../src/migrations';

try { process.loadEnvFile(resolve(process.cwd(), '../../apps/api/.env')); }
catch { /* The explicit missing-variable check below provides the actionable error. */ }

const apiUrl = (process.env.SCTF_API_URL || 'http://localhost:4001/api/v1').replace(/\/$/, '');
const webUrl = (process.env.SCTF_WEB_URL || 'http://localhost:3000').replace(/\/$/, '');

// Optional HTTP Basic credentials (user:password) for a web deployment protected with Amplify password protection.
const webBasicAuth = process.env.SCTF_WEB_BASIC_AUTH;
const webInit: RequestInit | undefined = webBasicAuth
  ? { headers: { Authorization: `Basic ${Buffer.from(webBasicAuth).toString('base64')}` } }
  : undefined;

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
  const migrations = await client.query<{ version: number; filename: string; checksum: string }>('SELECT version, filename, checksum FROM sctf_schema_migrations ORDER BY version');
  await client.end();
  const expected = await loadMigrations(resolve(process.cwd(), 'migrations'));
  const comparison = compareMigrations(expected, migrations.rows);
  if (comparison.status !== 'current') throw new Error(`Database migrations are ${comparison.status}`);
  console.log(`OK database (${comparison.appliedCount} migrations, checksums current)`);

  await expectHttp(`${apiUrl}/health/ready`);
  await expectHttp(`${apiUrl}/vehicles`, { headers: { Authorization: `Bearer ${process.env.MANAGEMENT_API_KEY}` } });
  for (const path of ['/', '/vehicles', '/drivers', '/trips', '/maintenance', '/finance']) await expectHttp(`${webUrl}${path}`, webInit);
}

main().catch((error: unknown) => {
  console.error(`Smoke check failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
