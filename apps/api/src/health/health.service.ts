import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface HealthCheckResult {
  status: 'ok' | 'error';
  timestamp: string;
  uptime: number;
  database: 'connected' | 'disconnected' | 'unmigrated';
  redis: 'not_configured';
  version: string;
}

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  live() {
    return { status: 'ok' as const, timestamp: new Date().toISOString(), uptime: process.uptime(), version: process.env.npm_package_version || '0.0.0' };
  }

  async ready(): Promise<HealthCheckResult> {
    let dbStatus: HealthCheckResult['database'] = 'disconnected';
    try {
      const tables = await this.prisma.client.$queryRaw<Array<{ name: string | null }>>`
        SELECT to_regclass('public.sctf_schema_migrations')::text AS name
      `;
      if (!tables[0]?.name) {
        dbStatus = 'unmigrated';
      } else {
        const result = await this.prisma.client.$queryRaw<Array<{ count: bigint }>>`
          SELECT count(*) AS count FROM sctf_schema_migrations
        `;
        dbStatus = Number(result[0]?.count ?? 0) >= 7 ? 'connected' : 'unmigrated';
      }
    } catch {
      dbStatus = 'disconnected';
    }

    return {
      status: dbStatus === 'connected' ? 'ok' : 'error',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database: dbStatus,
      redis: 'not_configured',
      version: process.env.npm_package_version || '0.0.0',
    };
  }

  check() { return this.ready(); }
}
