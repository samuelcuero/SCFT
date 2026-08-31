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
    const status = exception instanceof HttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;
    const detail = exception instanceof HttpException
      ? exception.getResponse()
      : 'Error interno del servidor';

    response.status(status).json({
      error: {
        status,
        code: HttpStatus[status] ?? 'ERROR',
        message: typeof detail === 'string' ? detail : (detail as { message?: unknown }).message,
        details: typeof detail === 'object' ? detail : undefined,
        path: request.url,
        timestamp: new Date().toISOString(),
        correlationId: request.headers['x-correlation-id'] ?? null,
      },
    });
  }
}
