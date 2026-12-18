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
  let categoryId: string;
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
    const category = await prisma.client.categoriaGasto.create({ data: { nombre: 'Combustible integration', tipo: 'VARIABLE' } });
    categoryId = category.id.toString();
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
    await request(app.getHttpServer()).post('/api/v1/vehicles').set(management).send({ placa: 'TST-101', marca: 'SCTF', modelo: 'Integration', tipo: 'CAMION', anio: 2025 }).expect(409);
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
    await request(app.getHttpServer()).get(`/api/v1/vehicles/${vehicleId}`).set(management).expect(200).expect(({ body }) => {
      expect(body.odometroActualKm).toBe(142.5);
    });
    const kmSources = await prisma.client.kilometrajeFuente.findMany({ where: { vehiculoId: BigInt(vehicleId), fuente: 'ODOMETRO' } });
    expect(kmSources).toHaveLength(1);
    expect(Number(kmSources[0].valorKm)).toBe(142.5);
  });

  it('authenticates telemetry by device key and preserves idempotency', async () => {
    const provisioned = await request(app.getHttpServer()).post('/api/v1/devices').set(management).send({ serie: 'INTEGRATION-DEVICE', vehiculoId: vehicleId }).expect(201);
    await request(app.getHttpServer()).get('/api/v1/vehicles').set(management).expect(200).expect(({ body }) => {
      const vehicle = body.find((item: { id: string }) => item.id === vehicleId);
      expect(vehicle?.dispositivo).toBeDefined();
      expect(vehicle?.dispositivo).not.toHaveProperty('credencialHash');
    });
    await request(app.getHttpServer()).get(`/api/v1/vehicles/${vehicleId}`).set(management).expect(200).expect(({ body }) => {
      expect(body.dispositivo).toBeDefined();
      expect(body.dispositivo).not.toHaveProperty('credencialHash');
    });
    const currentDevice = await request(app.getHttpServer()).get('/api/v1/devices/me').set('X-Device-Key', provisioned.body.deviceKey).expect(200).expect(({ body }) => {
      expect(body.vehicle.id).toBe(vehicleId);
      expect(body.telemetry).toMatchObject({ intervalSeconds: 30, accuracy: 'HIGH' });
      expect(new URL(body.telemetry.ingestionUrl).pathname).toBe('/api/v1/telemetry/osmand');
    });
    const position = { idMensaje: randomUUID(), tDispositivo: new Date().toISOString(), lat: 3.4516, lng: -76.532, precisionM: 8 };
    await request(app.getHttpServer()).post('/api/v1/telemetry/positions').send(position).expect(401);
    await request(app.getHttpServer()).post('/api/v1/telemetry/positions').set('X-Device-Key', provisioned.body.deviceKey).send(position).expect(202).expect(({ body }) => expect(body.status).toBe('VALIDO'));
    await request(app.getHttpServer()).post('/api/v1/telemetry/positions').set('X-Device-Key', provisioned.body.deviceKey).send(position).expect(202).expect(({ body }) => expect(body.status).toBe('DUPLICADO'));
    await request(app.getHttpServer()).get(`/api/v1/telemetry/vehicles/${vehicleId}/latest`).set(management).expect(200).expect(({ body }) => {
      expect(body.vehiculoId).toBe(vehicleId);
      expect(typeof body.dispositivoId).toBe('string');
    });
    await request(app.getHttpServer()).post('/api/v1/devices').set(management).send({ serie: 'MISSING-VEHICLE', vehiculoId: '999999' }).expect(404);

    const osmandTimestamp = Math.floor((Date.now() - 120_000) / 1000) * 1000;
    const osmandQuery = { id: provisioned.body.deviceKey, timestamp: String(osmandTimestamp / 1000), lat: '3.452', lon: '-76.533', accuracy: '7', speed: '10', bearing: '90', batt: '80', charge: 'false' };
    const uploadPath = new URL(currentDevice.body.telemetry.ingestionUrl).pathname;
    const firstOsmAnd = await request(app.getHttpServer()).post(uploadPath).type('form').send(osmandQuery).expect(200);
    expect(firstOsmAnd.body.status).toBe('VALIDO');
    await request(app.getHttpServer()).post(uploadPath).type('form').send(osmandQuery).expect(200).expect(({ body }) => expect(body.status).toBe('DUPLICADO'));
    await request(app.getHttpServer()).get('/api/v1/telemetry/osmand').query(osmandQuery).expect(200).expect(({ body }) => expect(body.status).toBe('DUPLICADO'));
    expect(await prisma.client.mensajeTelemetria.count({ where: { idMensaje: firstOsmAnd.body.idMensaje } })).toBe(1);
    expect(await prisma.client.posicion.count({ where: { tDispositivo: new Date(osmandTimestamp) } })).toBe(1);
    const storedPosition = await prisma.client.posicion.findFirstOrThrow({ where: { tDispositivo: new Date(osmandTimestamp) } });
    // The database stores speed to one decimal place.
    expect(Number(storedPosition.velocidadKmh)).toBe(18.5);
    const storedMessage = await prisma.client.mensajeTelemetria.findFirstOrThrow({ where: { idMensaje: firstOsmAnd.body.idMensaje } });
    expect(JSON.stringify(storedMessage.payloadOriginal)).not.toContain(provisioned.body.deviceKey);
    await request(app.getHttpServer()).get('/api/v1/devices/me').set('X-Device-Key', provisioned.body.deviceKey).expect(200).expect(({ body }) => {
      expect(body.lastSeenAt).not.toBeNull();
    });
    await request(app.getHttpServer()).post(uploadPath).type('form').send({ ...osmandQuery, id: 'sctf_unknown_credential' }).expect(401);
    await request(app.getHttpServer()).post(uploadPath).type('form').send({ ...osmandQuery, id: '' }).expect(400);
    await request(app.getHttpServer()).post(uploadPath).type('form').send({ ...osmandQuery, lat: 'invalid' }).expect(400);
    const beforeInvalid = await prisma.client.posicion.count({ where: { vehiculoId: BigInt(vehicleId) } });
    await request(app.getHttpServer()).post(uploadPath).type('form').send({
      ...osmandQuery,
      timestamp: String(osmandTimestamp + 1),
      valid: 'false',
    }).expect(200).expect(({ body }) => expect(body.status).toBe('INVALIDO'));
    expect(await prisma.client.posicion.count({ where: { vehiculoId: BigInt(vehicleId) } })).toBe(beforeInvalid);
    await request(app.getHttpServer()).get(`/api/v1/telemetry/vehicles/${vehicleId}/latest`).set(management).expect(200).expect(({ body }) => {
      expect(new Date(body.tDispositivo).getTime()).toBeGreaterThan(osmandTimestamp);
    });
  });

  it('supports unassigned devices, credential rotation, and revocation', async () => {
    const provisioned = await request(app.getHttpServer()).post('/api/v1/devices').set(management).send({ serie: 'UNASSIGNED-DEVICE' }).expect(201);
    await request(app.getHttpServer()).get('/api/v1/devices/me').set('X-Device-Key', provisioned.body.deviceKey).expect(200).expect(({ body }) => expect(body.vehicle).toBeNull());
    const upload = { id: provisioned.body.deviceKey, timestamp: Math.floor(Date.now() / 1000), lat: 3.45, lon: -76.53, accuracy: 8 };
    await request(app.getHttpServer()).post('/api/v1/telemetry/osmand').type('form').send(upload).expect(200);
    const positionCount = await prisma.client.posicion.count({ where: { dispositivoId: BigInt(provisioned.body.id) } });
    expect(positionCount).toBe(0);

    const rotated = await request(app.getHttpServer()).post(`/api/v1/devices/${provisioned.body.id}/rotate-key`).set(management).expect(200);
    expect(rotated.body.deviceKey).not.toBe(provisioned.body.deviceKey);
    await request(app.getHttpServer()).get('/api/v1/devices/me').set('X-Device-Key', provisioned.body.deviceKey).expect(401);
    await request(app.getHttpServer()).post('/api/v1/telemetry/osmand').type('form').send(upload).expect(401);
    await request(app.getHttpServer()).get('/api/v1/devices/me').set('X-Device-Key', rotated.body.deviceKey).expect(200);
    await request(app.getHttpServer()).post(`/api/v1/devices/${provisioned.body.id}/revoke`).set(management).expect(200);
    await request(app.getHttpServer()).get('/api/v1/devices/me').set('X-Device-Key', rotated.body.deviceKey).expect(401);
    await request(app.getHttpServer()).post('/api/v1/telemetry/osmand').type('form').send({ ...upload, id: rotated.body.deviceKey }).expect(401);
  });

  it('uses the configured local actor, applies freight policy, and enforces financial closing lifecycle', async () => {
    await request(app.getHttpServer()).post('/api/v1/finance/incomes').set(management).send({ viajeId: tripId, concepto: 'Estadía', valor: 0.3 }).expect(201).expect(({ body }) => expect(body.creadoPor).toBeDefined());
    await request(app.getHttpServer()).post('/api/v1/finance/expenses').set(management).send({ viajeId: tripId, categoriaId: categoryId, valor: 0.1, fechaGasto: '2026-01-01' }).expect(201);
    await request(app.getHttpServer()).get(`/api/v1/finance/trips/${tripId}`).set(management).expect(200).expect(({ body }) => {
      expect(body.fleteBruto).toBe(250000);
      expect(body.totalIngresos).toBe(250000.3);
      expect(body.totalGastos).toBe(0.1);
      expect(body.margenNeto).toBe(250000.2);
    });
    await request(app.getHttpServer()).post('/api/v1/finance/expenses').set(management).send({ viajeId: tripId, categoriaId: '999999', valor: 1, fechaGasto: '2026-01-01' }).expect(404);

    // Close trip, verify 409 block on new expenses/incomes, reopen, mutate, and re-close without P2002
    await request(app.getHttpServer()).post(`/api/v1/finance/trips/${tripId}/close`).set(management).send({ observaciones: 'Cierre inicial' }).expect(201);
    await request(app.getHttpServer()).post('/api/v1/finance/expenses').set(management).send({ viajeId: tripId, categoriaId: categoryId, valor: 10, fechaGasto: '2026-01-02' }).expect(409);
    await request(app.getHttpServer()).post('/api/v1/finance/incomes').set(management).send({ viajeId: tripId, concepto: 'Otro', valor: 10 }).expect(409);
    await request(app.getHttpServer()).post(`/api/v1/finance/trips/${tripId}/reopen`).set(management).send({ motivo: 'Ajuste de peaje' }).expect(201);
    await request(app.getHttpServer()).post('/api/v1/finance/expenses').set(management).send({ viajeId: tripId, categoriaId: categoryId, valor: 10, fechaGasto: '2026-01-02' }).expect(201);
    await request(app.getHttpServer()).post(`/api/v1/finance/trips/${tripId}/close`).set(management).send({ observaciones: 'Re-cierre' }).expect(201);

    // Freight Option A: fleteBruto + extras, and no duplicate count when FLETE income equals fleteBruto
    const freightTrip = await request(app.getHttpServer()).post('/api/v1/trips').set(management).send({
      vehiculoId: vehicleId,
      conductorId: driverId,
      origen: 'Bogotá',
      destino: 'Medellín',
      kmInicial: 142.5,
      fleteBruto: 4_500_000,
    }).expect(201);
    await request(app.getHttpServer()).post('/api/v1/finance/incomes').set(management).send({
      viajeId: freightTrip.body.id,
      concepto: 'Sobrecargo',
      valor: 200_000,
    }).expect(201);
    await request(app.getHttpServer()).get(`/api/v1/finance/trips/${freightTrip.body.id}`).set(management).expect(200).expect(({ body }) => {
      expect(body.totalIngresos).toBe(4_700_000);
    });
    await request(app.getHttpServer()).post('/api/v1/finance/incomes').set(management).send({
      viajeId: freightTrip.body.id,
      concepto: 'FLETE',
      valor: 4_500_000,
    }).expect(201);
    await request(app.getHttpServer()).get(`/api/v1/finance/trips/${freightTrip.body.id}`).set(management).expect(200).expect(({ body }) => {
      expect(body.totalIngresos).toBe(4_700_000);
    });

    const plan = await request(app.getHttpServer()).post('/api/v1/maintenance/plans').set(management).send({ vehiculoId: vehicleId, nombreTarea: 'Cambio de aceite', intervaloKm: 5000 }).expect(201);
    await request(app.getHttpServer()).post('/api/v1/maintenance/register').set(management).send({ planId: plan.body.id, vehiculoId: '999999', kmAlMomento: 200 }).expect(409);
    await request(app.getHttpServer()).post('/api/v1/maintenance/register').set(management).send({ planId: plan.body.id, vehiculoId: vehicleId, kmAlMomento: 200 }).expect(201).expect(({ body }) => expect(typeof body.registradoPor).toBe('string'));
  });

  it('returns a clear failure when the configured local actor is unavailable', async () => {
    // The previous test leaves the trip financially closed; reopen it so the actor check is reached.
    await request(app.getHttpServer()).post(`/api/v1/finance/trips/${tripId}/reopen`).set(management).send({ motivo: 'Preparar prueba de actor' }).expect(201);
    await prisma.client.usuario.update({ where: { email: 'integration@sctf.test' }, data: { activo: false } });
    try {
      await request(app.getHttpServer()).post('/api/v1/finance/incomes').set(management).send({ viajeId: tripId, concepto: 'Debe fallar', valor: 1 }).expect(503);
    } finally {
      await prisma.client.usuario.update({ where: { email: 'integration@sctf.test' }, data: { activo: true } });
    }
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
