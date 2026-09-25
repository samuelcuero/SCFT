import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '@sctf/database';
import type { Environment } from '../config/environment';

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  readonly client: PrismaClient = prisma;

  constructor(private readonly configuration: ConfigService<Environment, true>) {}

  async onModuleInit() {
    try {
      await this.client.$connect();
    } catch (error) {
      const code = error instanceof Prisma.PrismaClientInitializationError ? error.errorCode : undefined;
      const database = new URL(this.configuration.get('DATABASE_URL', { infer: true }));
      const location = `${database.hostname}:${database.port || '5432'}`;
      if (code === 'P1001') throw new Error(`PostgreSQL is unavailable at ${location}. Run pnpm dev:setup, then pnpm dev:check.`);
      throw new Error(`PostgreSQL startup check failed at ${location}${code ? ` (${code})` : ''}. Run pnpm dev:check.`);
    }
  }

  async onModuleDestroy() {
    await this.client.$disconnect();
  }
}
