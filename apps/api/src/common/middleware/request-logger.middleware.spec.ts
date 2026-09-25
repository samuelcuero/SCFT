import { Logger } from '@nestjs/common';
import { EventEmitter } from 'node:events';
import type { NextFunction, Request, Response } from 'express';
import { requestLoggerMiddleware } from './request-logger.middleware';

describe('requestLoggerMiddleware', () => {
  it('never records an OsmAnd query credential', () => {
    const secret = 'sctf_secret_tracking_credential';
    const log = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    const response = new EventEmitter() as EventEmitter & { statusCode: number };
    response.statusCode = 200;
    const request = {
      method: 'GET',
      path: '/api/v1/telemetry/osmand',
      originalUrl: `/api/v1/telemetry/osmand?id=${secret}&lat=3.4`,
      headers: {},
    } as Request;

    requestLoggerMiddleware(request, response as unknown as Response, (() => undefined) as NextFunction);
    response.emit('finish');

    const output = String(log.mock.calls[0]?.[0]);
    expect(output).toContain('/api/v1/telemetry/osmand');
    expect(output).not.toContain(secret);
    expect(output).not.toContain('?id=');
    log.mockRestore();
  });
});
