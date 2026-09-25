import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const logger = new Logger('HTTP');

export function requestLoggerMiddleware(request: Request, response: Response, next: NextFunction) {
  const startedAt = process.hrtime.bigint();
  response.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    logger.log(JSON.stringify({
      method: request.method,
      // Query parameters can contain opaque tracker credentials (OsmAnd `id`).
      path: request.path,
      status: response.statusCode,
      durationMs: Number(durationMs.toFixed(1)),
      correlationId: request.headers['x-correlation-id'],
    }));
  });
  next();
}
