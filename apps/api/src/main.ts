import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors();
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  const config = new DocumentBuilder()
    .setTitle('SCTF API')
    .setDescription('Sistema de Control y Telemetría de Flotas')
    .setVersion('1.0')
    .addTag('health', 'Health check endpoints')
    .addTag('fleet', 'Fleet management (vehicles, drivers)')
    .addTag('telemetry', 'Telemetry ingestion and queries')
    .addTag('operations', 'Trip management and operations')
    .addTag('maintenance', 'Maintenance plans and alerts')
    .addTag('finance', 'Expenses, incomes and financial closing')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  const port = process.env.PORT || 4001;
  await app.listen(port);
  console.log(`SCTF API running on http://localhost:${port}`);
  console.log(`Swagger docs at http://localhost:${port}/docs`);
}
bootstrap();
