import { PrismaClient } from '@prisma/client';
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export * from '@prisma/client';

export interface MigrationFile { version: number; filename: string; checksum: string; sql: string }
export interface AppliedMigration { version: number; filename: string; checksum: string }
export type MigrationIssueKind = 'missing' | 'extra' | 'filename_mismatch' | 'checksum_mismatch';
export interface MigrationIssue { kind: MigrationIssueKind; version: number; expectedFilename?: string; appliedFilename?: string }
export interface MigrationComparison { status: 'current' | MigrationIssueKind; expectedCount: number; appliedCount: number; issues: MigrationIssue[] }

const MIGRATION_PATTERN = /^V(\d+)__.+\.sql$/;

export async function loadMigrations(directory: string): Promise<MigrationFile[]> {
  const filenames = (await readdir(directory)).filter((name) => MIGRATION_PATTERN.test(name));
  const migrations = await Promise.all(filenames.map(async (filename) => {
    const sql = await readFile(resolve(directory, filename), 'utf8');
    return { version: Number(filename.match(MIGRATION_PATTERN)![1]), filename, checksum: createHash('sha256').update(sql).digest('hex'), sql };
  }));
  const ordered = migrations.sort((left, right) => left.version - right.version);
  if (ordered.length === 0) throw new Error(`No migration files found in ${directory}`);
  const duplicate = ordered.find((migration, index) => index > 0 && ordered[index - 1].version === migration.version);
  if (duplicate) throw new Error(`Duplicate migration version V${String(duplicate.version).padStart(3, '0')}`);
  return ordered;
}

export function compareMigrations(expected: MigrationFile[], applied: AppliedMigration[]): MigrationComparison {
  const expectedByVersion = new Map(expected.map((migration) => [migration.version, migration]));
  const appliedByVersion = new Map(applied.map((migration) => [migration.version, migration]));
  const issues: MigrationIssue[] = [];
  for (const migration of expected) {
    const actual = appliedByVersion.get(migration.version);
    if (!actual) issues.push({ kind: 'missing', version: migration.version, expectedFilename: migration.filename });
    else if (actual.filename !== migration.filename) issues.push({ kind: 'filename_mismatch', version: migration.version, expectedFilename: migration.filename, appliedFilename: actual.filename });
    else if (actual.checksum.trim() !== migration.checksum) issues.push({ kind: 'checksum_mismatch', version: migration.version, expectedFilename: migration.filename, appliedFilename: actual.filename });
  }
  for (const migration of applied) {
    if (!expectedByVersion.has(migration.version)) issues.push({ kind: 'extra', version: migration.version, appliedFilename: migration.filename });
  }
  const precedence: MigrationIssueKind[] = ['checksum_mismatch', 'filename_mismatch', 'missing', 'extra'];
  const status = precedence.find((kind) => issues.some((issue) => issue.kind === kind)) ?? 'current';
  return { status, expectedCount: expected.length, appliedCount: applied.length, issues };
}
