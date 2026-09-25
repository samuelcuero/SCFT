export default async function globalTeardown() {
  const connectionString = process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/sctf_test?schema=public';
  process.env.DATABASE_URL = connectionString;
  const { dropTestDatabase } = await import('../../../packages/database/src/test-database');
  await dropTestDatabase(connectionString);
}
