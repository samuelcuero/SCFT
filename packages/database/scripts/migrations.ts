import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

export interface MigrationFile { version: number; filename: string; checksum: string; sql: string }
const MIGRATION_PATTERN = /^V(\d+)__.+\.sql$/;

export async function loadMigrations(directory = resolve(process.cwd(), 'migrations')): Promise<MigrationFile[]> {
  const filenames = (await readdir(directory)).filter((name) => MIGRATION_PATTERN.test(name));
  const migrations = await Promise.all(filenames.map(async (filename) => {
    const sql = await readFile(resolve(directory, filename), 'utf8');
    return { version: Number(filename.match(MIGRATION_PATTERN)![1]), filename, checksum: createHash('sha256').update(sql).digest('hex'), sql };
  }));
  const ordered = migrations.sort((left, right) => left.version - right.version);
  const duplicate = ordered.find((migration, index) => index > 0 && ordered[index - 1].version === migration.version);
  if (duplicate) throw new Error(`Duplicate migration version V${String(duplicate.version).padStart(3, '0')}`);
  return ordered;
}
