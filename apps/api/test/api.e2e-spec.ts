import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request = require('supertest');
import { randomUUID } from 'node:crypto';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { ApiExceptionFilter } from '../src/common/filters/api-exception.filter';
import { correlationIdMiddleware } from '../src/common/middleware/correlation-id.middleware';

describe('SCTF API integration', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let vehicleId: string;
  let driverId: string;
  let tripId: string;
  const management = { Authorization: 'Bearer integration-management-key' };

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.use(correlationIdMiddleware);
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    app.useGlobalFilters(new ApiExceptionFilter());
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.client.usuario.create({ data: { email: 'integration@sctf.test', nombre: 'Integration', passwordHash: 'not-used' } });
    await prisma.client.categoriaGasto.create({ data: { nombre: 'Combustible integration', tipo: 'VARIABLE' } });
  });

  afterAll(async () => { await app.close(); });

  it('enforces the temporary management credential', async () => {
    await request(app.getHttpServer()).get('/api/v1/vehicles').expect(401);
    await request(app.getHttpServer()).get('/api/v1/vehicles').set('Authorization', 'Bearer wrong-key').expect(401);
  });

  it('reports liveness and exact migration readiness', async () => {
    await request(app.getHttpServer()).get('/api/v1/health/live').expect(200).expect(({ body }) => expect(body.status).toBe('ok'));
    await request(app.getHttpServer()).get('/api/v1/health/ready').expect(200).expect(({ body }) => expect(body.migrations).toBe('current'));
  });

  it('creates, lists, and gets a vehicle with string IDs', async () => {
    const created = await request(app.getHttpServer()).post('/api/v1/vehicles').set(management).send({ placa: 'TST-101', marca: 'SCTF', modelo: 'Integration', tipo: 'CAMION', anio: 2025, odometroInicialKm: 100 }).expect(201);
    vehicleId = created.body.id;
    expect(typeof vehicleId).toBe('string');
    await request(app.getHttpServer()).get('/api/v1/vehicles').set(management).expect(200).expect(({ body }) => expect(body.some((item: { id: string }) => item.id === vehicleId)).toBe(true));
    await request(app.getHttpServer()).get(`/api/v1/vehicles/${vehicleId}`).set(management).expect(200).expect(({ body }) => expect(body.id).toBe(vehicleId));
  });

  it('creates, lists, and gets a driver with string IDs', async () => {
    const created = await request(app.getHttpServer()).post('/api/v1/drivers').set(management).send({ nombre: 'Conductora Integration', identificacion: 'INT-DRIVER-1', licencia: 'INT-LIC-1', vencimientoLicencia: '2028-01-01' }).expect(201);
    driverId = created.body.id;
    expect(typeof driverId).toBe('string');
    await request(app.getHttpServer()).get('/api/v1/drivers').set(management).expect(200).expect(({ body }) => expect(body.some((item: { id: string }) => item.id === driverId)).toBe(true));
    await request(app.getHttpServer()).get(`/api/v1/drivers/${driverId}`).set(management).expect(200).expect(({ body }) => expect(body.id).toBe(driverId));
  });

  it('creates and enforces explicit trip transitions', async () => {
    const created = await request(app.getHttpServer()).post('/api/v1/trips').set(management).send({ vehiculoId: vehicleId, conductorId: driverId, origen: 'Cali', destino: 'Palmira', kmInicial: 100, fleteBruto: 250000 }).expect(201);
    tripId = created.body.id;
    expect(created.body.estado).toBe('PROGRAMADO');
    await request(app.getHttpServer()).get('/api/v1/trips').set(management).expect(200);
    await request(app.getHttpServer()).get(`/api/v1/trips/${tripId}`).set(management).expect(200);
    await request(app.getHttpServer()).patch(`/api/v1/trips/${tripId}/start`).set(management).expect(200).expect(({ body }) => expect(body.estado).toBe('EN_CURSO'));
    await request(app.getHttpServer()).patch(`/api/v1/trips/${tripId}/start`).set(management).expect(409);
    await request(app.getHttpServer()).patch(`/api/v1/trips/${tripId}/finish`).set(management).send({ kmFinal: 142.5 }).expect(200).expect(({ body }) => expect(body.estado).toBe('FINALIZADO'));
  });

  it('authenticates telemetry by device key and preserves idempotency', async () => {
    const provisioned = await request(app.getHttpServer()).post('/api/v1/devices').set(management).send({ serie: 'INTEGRATION-DEVICE', vehiculoId: vehicleId }).expect(201);
    const position = { idMensaje: randomUUID(), tDispositivo: new Date().toISOString(), lat: 3.4516, lng: -76.532, precisionM: 8 };
    await request(app.getHttpServer()).post('/api/v1/telemetry/positions').send(position).expect(401);
    await request(app.getHttpServer()).post('/api/v1/telemetry/positions').set('X-Device-Key', provisioned.body.deviceKey).send(position).expect(202).expect(({ body }) => expect(body.status).toBe('VALIDO'));
    await request(app.getHttpServer()).post('/api/v1/telemetry/positions').set('X-Device-Key', provisioned.body.deviceKey).send(position).expect(202).expect(({ body }) => expect(body.status).toBe('DUPLICADO'));
    await request(app.getHttpServer()).get(`/api/v1/telemetry/vehicles/${vehicleId}/latest`).set(management).expect(200).expect(({ body }) => {
      expect(body.vehiculoId).toBe(vehicleId);
      expect(typeof body.dispositivoId).toBe('string');
    });
  });

  it('serializes finance category IDs and returns normalized errors', async () => {
    await request(app.getHttpServer()).get('/api/v1/finance/categories').set(management).expect(200).expect(({ body }) => expect(typeof body[0].id).toBe('string'));
    const response = await request(app.getHttpServer()).get('/api/v1/vehicles/999999999999999999999999').set(management).set('X-Correlation-Id', 'integration-correlation').expect(400);
    expect(response.body.error).toMatchObject({ status: 400, correlationId: 'integration-correlation' });
    expect(() => JSON.stringify(response.body)).not.toThrow();
    await request(app.getHttpServer()).post('/api/v1/devices').set(management).send({ serie: 'OUT-OF-RANGE', vehiculoId: '999999999999999999999999' }).expect(400);
    await request(app.getHttpServer()).get('/api/v1/maintenance/plans?vehiculoId=999999999999999999999999').set(management).expect(400);
  });

  it('fails readiness for missing, extra, or checksum-drifted migrations and recovers', async () => {
    const rows = await prisma.client.$queryRaw<Array<{ version: number; filename: string; checksum: string; applied_at: Date }>>`SELECT version, filename, checksum, applied_at FROM sctf_schema_migrations WHERE version = 1`;
    const row = rows[0];

    try {
      await prisma.client.$executeRaw`DELETE FROM sctf_schema_migrations WHERE version = 1`;
      await request(app.getHttpServer()).get('/api/v1/health/ready').expect(503).expect(({ body }) => expect(body.error.details.readiness.migrations).toBe('missing'));
    } finally {
      await prisma.client.$executeRaw`INSERT INTO sctf_schema_migrations (version, filename, checksum, applied_at) VALUES (${row.version}, ${row.filename}, ${row.checksum}, ${row.applied_at}) ON CONFLICT (version) DO UPDATE SET filename = EXCLUDED.filename, checksum = EXCLUDED.checksum, applied_at = EXCLUDED.applied_at`;
    }

    try {
      await prisma.client.$executeRaw`INSERT INTO sctf_schema_migrations (version, filename, checksum) VALUES (999, 'V999__integration_extra.sql', ${'f'.repeat(64)})`;
      await request(app.getHttpServer()).get('/api/v1/health/ready').expect(503).expect(({ body }) => expect(body.error.details.readiness.migrations).toBe('extra'));
    } finally {
      await prisma.client.$executeRaw`DELETE FROM sctf_schema_migrations WHERE version = 999`;
    }

    try {
      await prisma.client.$executeRaw`UPDATE sctf_schema_migrations SET checksum = ${'0'.repeat(64)} WHERE version = 1`;
      await request(app.getHttpServer()).get('/api/v1/health/ready').expect(503).expect(({ body }) => expect(body.error.details.readiness.migrations).toBe('checksum_mismatch'));
    } finally {
      await prisma.client.$executeRaw`UPDATE sctf_schema_migrations SET checksum = ${row.checksum} WHERE version = 1`;
    }

    await request(app.getHttpServer()).get('/api/v1/health/ready').expect(200);
  });
});
