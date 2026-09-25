import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import type { Environment } from '../config/environment';

/** Temporary local identity until the management token carries user claims. */
@Injectable()
export class LocalActorService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configuration: ConfigService<Environment, true>,
  ) {}

  async resolveId(): Promise<bigint> {
    const email = this.configuration.get('LOCAL_ACTOR_EMAIL', { infer: true });
    const actor = await this.prisma.client.usuario.findUnique({
      where: { email },
      select: { id: true, activo: true },
    });
    if (!actor || !actor.activo) {
      throw new ServiceUnavailableException(
        `El actor local configurado (${email}) no existe o está inactivo. Ejecute pnpm --filter @sctf/database db:seed o ajuste LOCAL_ACTOR_EMAIL.`,
      );
    }
    return actor.id;
  }
}
