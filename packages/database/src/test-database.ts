import { Client } from 'pg';
import { applyMigrations } from './migration-runner';

export function assertTestDatabaseUrl(connectionString: string) {
  const url = new URL(connectionString);
  const databaseName = decodeURIComponent(url.pathname.slice(1));
  if (!/^[a-z0-9_]+_test$/.test(databaseName)) throw new Error('Integration database name must end with _test');
  return { url, databaseName };
}

export async function recreateTestDatabase(connectionString: string, migrationsDirectory: string) {
  const { url, databaseName } = assertTestDatabaseUrl(connectionString);
  const adminUrl = new URL(url);
  adminUrl.pathname = '/postgres';
  const admin = new Client({ connectionString: adminUrl.toString() });
  await admin.connect();
  try {
    await admin.query('SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()', [databaseName]);
    await admin.query(`DROP DATABASE IF EXISTS "${databaseName}"`);
    await admin.query(`CREATE DATABASE "${databaseName}"`);
  } finally { await admin.end(); }
  await applyMigrations(connectionString, migrationsDirectory, () => undefined);
}

export async function dropTestDatabase(connectionString: string) {
  const { url, databaseName } = assertTestDatabaseUrl(connectionString);
  const adminUrl = new URL(url);
  adminUrl.pathname = '/postgres';
  const admin = new Client({ connectionString: adminUrl.toString() });
  await admin.connect();
  try {
    await admin.query('SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()', [databaseName]);
    await admin.query(`DROP DATABASE IF EXISTS "${databaseName}"`);
  } finally { await admin.end(); }
}
