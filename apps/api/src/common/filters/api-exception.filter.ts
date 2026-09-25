import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express';

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();
    const prismaCode = typeof exception === 'object' && exception !== null && 'code' in exception
      ? String((exception as { code?: unknown }).code)
      : null;
    const databaseUnavailable = prismaCode === 'P1001';
    const databaseUnmigrated = prismaCode === 'P2021' || prismaCode === 'P2022';
    const uniqueConflict = prismaCode === 'P2002';
    const missingRecord = prismaCode === 'P2025';
    const relationConflict = prismaCode === 'P2003';
    const status = exception instanceof HttpException
      ? exception.getStatus()
      : databaseUnavailable || databaseUnmigrated
        ? HttpStatus.SERVICE_UNAVAILABLE
        : uniqueConflict || relationConflict
          ? HttpStatus.CONFLICT
          : missingRecord
            ? HttpStatus.NOT_FOUND
        : HttpStatus.INTERNAL_SERVER_ERROR;
    const detail = exception instanceof HttpException
      ? exception.getResponse()
      : databaseUnavailable
        ? 'PostgreSQL no está disponible. Ejecute pnpm dev:setup y pnpm dev:check.'
        : databaseUnmigrated
          ? 'El esquema de PostgreSQL está incompleto. Ejecute pnpm --filter @sctf/database db:migrate.'
          : uniqueConflict
            ? 'El recurso ya existe o entra en conflicto con un registro activo'
            : relationConflict
              ? 'La operación entra en conflicto con recursos relacionados'
              : missingRecord
                ? 'El recurso solicitado no existe'
          : 'Error interno del servidor';

    response.status(status).json({
      error: {
        status,
        code: HttpStatus[status] ?? 'ERROR',
        message: typeof detail === 'string' ? detail : (detail as { message?: unknown }).message,
        details: typeof detail === 'object' ? detail : undefined,
        path: request.path,
        timestamp: new Date().toISOString(),
        correlationId: request.headers['x-correlation-id'] ?? null,
      },
    });
  }
}
