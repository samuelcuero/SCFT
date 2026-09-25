import { CanActivate, ExecutionContext, Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { createHash, timingSafeEqual } from 'node:crypto';
import { IS_PUBLIC_KEY } from './public.decorator';

@Injectable()
export class ManagementAuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [context.getHandler(), context.getClass()]);
    if (isPublic) return true;

    const configuredToken = this.config.get<string>('MANAGEMENT_API_KEY');
    if (!configuredToken) throw new ServiceUnavailableException('MANAGEMENT_API_KEY no está configurada');
    const request = context.switchToHttp().getRequest<{ headers: { authorization?: string } }>();
    const suppliedToken = request.headers.authorization?.replace(/^Bearer\s+/i, '');
    if (!suppliedToken || !this.matches(suppliedToken, configuredToken)) {
      throw new UnauthorizedException('Credencial de gestión inválida');
    }
    return true;
  }

  private matches(left: string, right: string) {
    return timingSafeEqual(
      createHash('sha256').update(left).digest(),
      createHash('sha256').update(right).digest(),
    );
  }
}
