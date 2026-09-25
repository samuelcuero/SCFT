import { resolve } from 'node:path';

export default async function globalSetup() {
  const connectionString = process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/sctf_test?schema=public';
  process.env.DATABASE_URL = connectionString;
  const { recreateTestDatabase } = await import('../../../packages/database/src/test-database');
  await recreateTestDatabase(connectionString, resolve(__dirname, '../../../packages/database/migrations'));
}
