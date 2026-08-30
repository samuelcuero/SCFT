import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client'; // 1. Importamos el tipo oficial de Prisma
import { prisma } from '@sctf/database';       // Tu instancia compartida

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  // 2. Añadimos el tipo explícito ": PrismaClient" para que sea portable en el monorrepo
  public client: PrismaClient = prisma; 

  async onModuleInit() {
    await this.client.$connect();
  }

  async onModuleDestroy() {
    await this.client.$disconnect();
  }
}

