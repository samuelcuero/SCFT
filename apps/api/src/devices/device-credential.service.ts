import { Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DeviceCredentialService {
  constructor(private readonly prisma: PrismaService) {}

  generate() {
    return `sctf_${randomBytes(32).toString('base64url')}`;
  }

  hash(credential: string) {
    return createHash('sha256').update(credential).digest('hex');
  }

  async authenticate(credential: string | undefined) {
    if (!credential) throw new UnauthorizedException('Falta la credencial del dispositivo');
    const device = await this.prisma.client.dispositivo.findFirst({
      where: { credencialHash: this.hash(credential) },
      include: {
        vehiculo: { select: { id: true, placa: true, marca: true, modelo: true } },
      },
    });
    if (!device?.activo) throw new UnauthorizedException('Credencial de dispositivo inválida o revocada');
    return device;
  }
}
