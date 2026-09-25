import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { compareMigrations, loadMigrations, type AppliedMigration, type MigrationComparison } from '@sctf/database';
import { resolve } from 'node:path';

export interface HealthCheckResult {
  status: 'ok' | 'error';
  timestamp: string;
  uptime: number;
  database: 'connected' | 'disconnected' | 'unmigrated';
  migrations: MigrationComparison['status'] | 'metadata_missing' | 'unavailable';
  migrationIssues: MigrationComparison['issues'];
  expectedMigrations: number;
  appliedMigrations: number;
  redis: 'not_configured';
  version: string;
}

@Injectable()
export class HealthService {
  private expectedMigrations?: ReturnType<HealthService['loadExpectedMigrations']>;

  constructor(private readonly prisma: PrismaService) {}

  live() {
    return { status: 'ok' as const, timestamp: new Date().toISOString(), uptime: process.uptime(), version: process.env.npm_package_version || '0.0.0' };
  }

  async ready(): Promise<HealthCheckResult> {
    let dbStatus: HealthCheckResult['database'] = 'disconnected';
    let migrationStatus: HealthCheckResult['migrations'] = 'unavailable';
    let migrationIssues: HealthCheckResult['migrationIssues'] = [];
    let expectedMigrations = 0;
    let appliedMigrations = 0;
    try {
      const tables = await this.prisma.client.$queryRaw<Array<{ name: string | null }>>`
        SELECT to_regclass('public.sctf_schema_migrations')::text AS name
      `;
      if (!tables[0]?.name) {
        dbStatus = 'unmigrated';
        migrationStatus = 'metadata_missing';
      } else {
        const applied = await this.prisma.client.$queryRaw<AppliedMigration[]>`
          SELECT version, filename, checksum FROM sctf_schema_migrations ORDER BY version
        `;
        appliedMigrations = applied.length;
        try {
          const expected = await (this.expectedMigrations ??= this.loadExpectedMigrations());
          const comparison = compareMigrations(expected, applied);
          expectedMigrations = comparison.expectedCount;
          migrationStatus = comparison.status;
          migrationIssues = comparison.issues;
          dbStatus = comparison.status === 'current' ? 'connected' : 'unmigrated';
        } catch {
          dbStatus = 'unmigrated';
          migrationStatus = 'unavailable';
        }
      }
    } catch {
      dbStatus = 'disconnected';
    }

    return {
      status: dbStatus === 'connected' ? 'ok' : 'error',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database: dbStatus,
      migrations: migrationStatus,
      migrationIssues,
      expectedMigrations,
      appliedMigrations,
      redis: 'not_configured',
      version: process.env.npm_package_version || '0.0.0',
    };
  }

  check() { return this.ready(); }

  private async loadExpectedMigrations() {
    const candidates = [
      resolve(process.cwd(), 'packages/database/migrations'),
      resolve(process.cwd(), '../../packages/database/migrations'),
      resolve(__dirname, '../../../../packages/database/migrations'),
      resolve(__dirname, '../../../../../packages/database/migrations'),
    ];
    let lastError: unknown;
    for (const candidate of candidates) {
      try { return await loadMigrations(candidate); }
      catch (error) { lastError = error; }
    }
    throw lastError;
  }
}
