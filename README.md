# SCTF — Sistema de Control y Telemetría de Flotas

SCTF centraliza vehículos, conductores, viajes, telemetría GPS, mantenimiento y finanzas. El MVP recibe posiciones directamente desde el smartphone hacia la API; Traccar Server no forma parte de la arquitectura vigente.

## Estado implementado

| Capacidad | Estado actual |
|---|---|
| PostgreSQL + TimescaleDB y Redis con Docker | Implementada para desarrollo local |
| Migraciones SQL versionadas V001–V009 | Implementadas; SQL es la autoridad del esquema |
| Vehículos, conductores, viajes y dispositivos | API y vistas operativas básicas |
| Ingesta JSON y adaptador OsmAnd para Traccar SDK | Implementada de forma síncrona e idempotente |
| Última posición, frescura y Mapbox | Implementada; Mapbox es opcional |
| Mantenimiento y finanzas | API y vistas parciales de MVP |
| App móvil Android (React Native + Traccar SDK) | Implementación inicial; falta validación en emulador/campo |
| Clerk/RBAC, BullMQ y R2 | Planificados; no se simulan como terminados |

## Inicio limpio y reproducible

Requisitos: Node.js 20.19 o superior, pnpm 9 y Docker con Compose. No se necesita instalar `psql` en el host.

```bash
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.local.example apps/web/.env.local
cp packages/database/.env.example packages/database/.env
pnpm install --frozen-lockfile
pnpm dev:setup
pnpm dev
```

Use el mismo valor de `MANAGEMENT_API_KEY` en la API y en la web. `NEXT_PUBLIC_MAPBOX_TOKEN` es opcional: sin él, la ficha y la telemetría siguen funcionando y la vista muestra un aviso en lugar del mapa.

`LOCAL_ACTOR_EMAIL` es una variable solo de la API para las escrituras locales de finanzas y mantenimiento. Su valor por defecto es `admin@sctf.local`, creado por el seed. No representa autenticación de usuario ni debe exponerse como `NEXT_PUBLIC_*`.

Servicios:

- Web: <http://localhost:3000>
- API: <http://localhost:4001/api/v1>
- Liveness: <http://localhost:4001/api/v1/health/live>
- Readiness: <http://localhost:4001/api/v1/health/ready>
- Swagger: <http://localhost:4001/docs>

`pnpm dev:setup` inicia PostgreSQL/TimescaleDB y Redis, aplica las migraciones con bloqueo y checksum, genera Prisma y ejecuta un seed idempotente. No borra datos existentes.

## Diagnóstico local

```bash
pnpm dev:check
pnpm smoke        # requiere API y web ya ejecutándose
pnpm lint
pnpm check-types
pnpm test
pnpm --filter @sctf/api test:integration  # recrea y elimina únicamente sctf_test
pnpm build
```

| Síntoma | Diagnóstico | Acción |
|---|---|---|
| Prisma `P1001` o readiness `503` | PostgreSQL detenido | Ejecute `pnpm dev:setup`; luego `pnpm dev:check` |
| `permission denied` al acceder a `/var/run/docker.sock` | La cuenta local no puede controlar Docker | Inicie Docker y agregue la cuenta al grupo Docker según el procedimiento de su sistema; vuelva a abrir la sesión y ejecute `pnpm dev:check` |
| Migración marcada `CHANGED` | Un SQL ya aplicado fue editado | Restaure ese archivo y cree una migración nueva |
| Web indica configuración incompleta | Falta env local de web | Copie `.env.local.example` y reinicie Next.js |
| API responde `401` | Las claves de API y web no coinciden | Iguale `MANAGEMENT_API_KEY`; nunca use `NEXT_PUBLIC_` |
| Puerto 3000, 4001, 5432 o 6379 ocupado | Otro proceso usa el puerto | Detenga el proceso o ajuste la configuración explícitamente |
| Mapa no disponible | Falta token Mapbox | Configure `NEXT_PUBLIC_MAPBOX_TOKEN`; el resto de la ficha funciona |
| Readiness indica migraciones faltantes, extra o modificadas | El estado aplicado difiere de los SQL locales | Ejecute `pnpm --filter @sctf/database db:status`; restaure SQL modificados o aplique los pendientes |
| `Cannot find module './NNN.js'` desde `.next/server` | Artefactos de desarrollo/producción antiguos o mezclados | Detenga Next y ejecute `pnpm --filter @sctf/web clean && pnpm --filter @sctf/web dev`; desarrollo usa `.next-dev` y producción usa `.next` |

## Autenticación técnica temporal

Las operaciones de gestión requieren `Authorization: Bearer <MANAGEMENT_API_KEY>`. La web utiliza esa clave únicamente en Server Components, Server Actions y Route Handlers; nunca se entrega al navegador. En producción, la interfaz se niega a usar esta autenticación temporal salvo que `ALLOW_TEMP_MANAGEMENT_AUTH=true` se establezca deliberadamente. Clerk/RBAC sigue pendiente.

La telemetría usa `X-Device-Key`. El seed crea el dispositivo local `MOBILE-001` con la clave `sctf_dev_device_key`:

```bash
curl -X POST http://localhost:4001/api/v1/telemetry/positions \
  -H 'Content-Type: application/json' \
  -H 'X-Device-Key: sctf_dev_device_key' \
  -d '{"idMensaje":"demo-001","tDispositivo":"2026-09-05T13:00:00.000Z","lat":3.4516,"lng":-76.5320,"precisionM":8}'
```

El formulario de dispositivos muestra una credencial nueva exactamente una vez. Guárdela en ese momento.

Traccar Client SDK usa el mismo valor como `deviceId` y envía OsmAnd mediante
`POST /api/v1/telemetry/osmand` con un formulario `application/x-www-form-urlencoded`
(GET se conserva para compatibilidad). SCTF convierte nudos a km/h, genera un
`idMensaje` determinístico y responde `200` también a duplicados o descartes por
calidad. El endpoint JSON anterior permanece para simuladores.

```bash
curl --request POST http://localhost:4001/api/v1/telemetry/osmand \
  --data-urlencode 'id=sctf_dev_device_key' \
  --data-urlencode "timestamp=$(date +%s)" \
  --data-urlencode 'lat=3.4516' \
  --data-urlencode 'lon=-76.5320' \
  --data-urlencode 'accuracy=8' \
  --data-urlencode 'speed=10'
```

Para ejecutar Android consulte [`apps/mobile/README.md`](apps/mobile/README.md).
La API debe definir `PUBLIC_API_URL` con una dirección alcanzable por el teléfono
y `TELEMETRY_INTERVAL_SECONDS=30`. Los proxies y proveedores de hosting deben
omitir o redactar el query string de `/telemetry/osmand`, porque contiene la
credencial `id`; los logs de NestJS ya registran solo el pathname.

## Migraciones

Los archivos `packages/database/migrations/VNNN__*.sql` son la fuente de verdad. El ejecutor mantiene `sctf_schema_migrations`, toma un advisory lock, aplica versiones pendientes en orden y rechaza cambios de checksum. Prisma es la capa de acceso, no el propietario del DDL TimescaleDB.

Las pruebas de integración usan exclusivamente una URL cuyo nombre de base termine en `_test` (`sctf_test` por defecto). El harness recrea esa base, aplica las migraciones desde cero y la elimina al terminar; se niega a operar sobre la base de desarrollo.

Los índices parciales, índices por expresión y configuración de hypertables permanecen definidos solamente en SQL porque Prisma no puede representarlos fielmente. Los índices relacionales compatibles están reflejados en `schema.prisma` con sus nombres reales.

La documentación de producto y arquitectura vive en [`docs/`](docs/README.md). Next.js 15 es la versión canónica. Retención, capacidad, RPO/RTO e imputación de costos fijos siguen siendo decisiones abiertas.
