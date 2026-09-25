import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ApiExceptionFilter } from './common/filters/api-exception.filter';
import { correlationIdMiddleware } from './common/middleware/correlation-id.middleware';
import { requestLoggerMiddleware } from './common/middleware/request-logger.middleware';
import { ConfigService } from '@nestjs/config';
import type { Environment } from './config/environment';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configuration = app.get(ConfigService<Environment, true>);

  app.enableCors({
    origin: configuration.get('CORS_ORIGINS', { infer: true }).split(',').map((origin) => origin.trim()),
    credentials: true,
  });
  app.use(correlationIdMiddleware);
  app.use(requestLoggerMiddleware);
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
  app.useGlobalFilters(new ApiExceptionFilter());
  app.enableShutdownHooks();

  const config = new DocumentBuilder()
    .setTitle('SCTF API')
    .setDescription('Sistema de Control y Telemetría de Flotas')
    .setVersion('1.0')
    .addBearerAuth({ type: 'http', scheme: 'bearer' }, 'managementToken')
    .addApiKey({ type: 'apiKey', in: 'header', name: 'X-Device-Key' }, 'deviceKey')
    .addApiKey({ type: 'apiKey', in: 'query', name: 'id' }, 'trackerCredential')
    .addTag('health', 'Health check endpoints')
    .addTag('fleet', 'Fleet management (vehicles, drivers)')
    .addTag('telemetry', 'Telemetry ingestion and queries')
    .addTag('operations', 'Trip management and operations')
    .addTag('maintenance', 'Maintenance plans and alerts')
    .addTag('finance', 'Expenses, incomes and financial closing')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  const port = configuration.get('PORT', { infer: true });
  await app.listen(port);
  console.log(`SCTF API running on http://localhost:${port}`);
  console.log(`Swagger docs at http://localhost:${port}/docs`);
}
void bootstrap().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'SCTF API startup failed');
  process.exitCode = 1;
});
