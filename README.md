# SCTF — Sistema de Control y Telemetría de Flotas

SCTF centraliza flota, conductores, viajes y telemetría GPS. El MVP usa el GPS del smartphone y envía posiciones directamente a la API cada ~30 segundos; **Traccar Server no forma parte de la arquitectura**.

## Estado real

| Capacidad | Estado |
|---|---|
| PostgreSQL + TimescaleDB y Redis locales | Implementada |
| Vehículos, conductores, viajes y dispositivos | API implementada |
| Ingesta autenticada, idempotente y transaccional | Implementada síncronamente |
| Directorio, última posición y Mapbox | Parcial |
| Clerk/RBAC, BullMQ, app móvil y R2 | Planificados |
| Mantenimiento y finanzas | API parcial |

## Requisitos y puesta en marcha

Requiere Node.js 20.19+, pnpm 9, Docker Compose y un token de Mapbox.

```bash
cp .env.example .env
pnpm install --frozen-lockfile
docker compose -f infrastructure/docker/docker-compose.yml up -d
pnpm --filter @sctf/database db:generate
for migration in packages/database/migrations/V*.sql; do psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$migration"; done
pnpm --filter @sctf/database db:seed
```

Las migraciones SQL versionadas son la fuente de verdad del esquema. Inicie ambos procesos:

```bash
pnpm --filter @sctf/api dev
pnpm --filter @sctf/web dev
```

Web: <http://localhost:3000> · API: <http://localhost:4001/api/v1> · Swagger: <http://localhost:4001/docs>

## Autenticación del MVP técnico

Gestión requiere `Authorization: Bearer $MANAGEMENT_API_KEY`; es temporal hasta Clerk/RBAC. Telemetría usa `X-Device-Key`. El seed local crea `MOBILE-001` con `sctf_dev_device_key`; no use esa clave fuera de local.

```bash
curl -X POST http://localhost:4001/api/v1/telemetry/positions \
  -H 'Content-Type: application/json' \
  -H 'X-Device-Key: sctf_dev_device_key' \
  -d '{"idMensaje":"demo-001","tDispositivo":"2026-08-31T13:00:00.000Z","lat":3.4516,"lng":-76.5320,"precisionM":8}'
```

## Calidad

```bash
pnpm lint
pnpm check-types
pnpm test
pnpm build
```

Next.js 15 es canónico. BullMQ, Clerk, R2 y el cliente móvil no se consideran terminados. Retención, capacidad, RPO/RTO e imputación fija siguen pendientes.

La especificación completa vive en [`docs/`](docs/README.md).
