# Changelog

Todos los cambios notables en este proyecto serán documentados en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/),
y este proyecto adhiere a la versionabilidad semántica.

## [0.3.0] - 2026-08-30

### Añadido - Fase 2: Database Foundation
- Migraciones SQL de referencia (V001-V006) para todas las entidades del dominio.
- Script de seed con roles, permisos, usuario administrador y datos de prueba.
- Hypertables TimescaleDB para `mensajes_telemetria`, `posiciones` y `eventos_telemetria` (chunks semanales).
- Modelo `EventoTelemetria` añadido al schema Prisma.
- Corrección del typo `fabricant` → `fabricante` en el modelo `Dispositivo`.

### Añadido - Fase 3: Backend Foundation
- Módulo `HealthModule` con endpoint `GET /api/v1/health` para verificación de estado.
- Prefijo global `api/v1` en todas las rutas del backend.
- Documentación Swagger automática en `/docs` con `@nestjs/swagger`.
- Decoradores `@ApiTags`, `@ApiOperation`, `@ApiResponse` en todos los controladores.
- Cliente API del frontend actualizado para usar el prefijo `/api/v1`.

### Añadido - Fase 4: Telemetry Ingestion MVP
- Validación de payloads con **Zod** (esquemas `TelemetryPositionSchema` y `TelemetryBatchSchema`).
- Endpoint `POST /api/v1/telemetry/positions` para ingesta individual.
- Endpoint `POST /api/v1/telemetry/positions/batch` para ingesta por lotes (max 100).
- Endpoint `GET /api/v1/telemetry/vehicles/:id/history` para historial de posiciones.
- Control de idempotencia: mensajes duplicados retornan `DUPLICADO` sin insertar.
- Evaluación de calidad del dato: precisión GPS, velocidad razonable, coordenadas válidas.

### Añadido - Fase 5: API Contract & Implementation
- Swagger UI funcional en `/docs` con especificación OpenAPI 3.0.
- Endpoints documentados: health, fleet (3), telemetry (4) — total 8 rutas.
- Verificación de conectividad: health check retorna `database: "connected"`.

### Añadido - Fase 6: Frontend Foundation
- `QueryProvider` para TanStack Query con configuración de `staleTime` de 30s.
- Store global con Zustand (`useAppStore`) para estado de vehículo seleccionado y sidebar.
- Componente `Map` con Mapbox GL JS para visualización geoespacial.
- Custom hooks: `useVehicles()`, `useVehicle(id)`, `useLatestTelemetry(vehiculoId)` con auto-refetch de 30s.

### Añadido - Fase 7: Primer Flujo Vertical
- Integración del componente `Map` en la página de detalle de vehículo (`/vehicles/[id]`).
- Visualización en tiempo real de la posición GPS del vehículo sobre Mapbox GL JS.
- Marcadores con popup informativo (placa, marca, modelo).
- Flujo completo: Traccar → NestJS → TimescaleDB → Next.js → Mapbox.

### Añadido - Fase 8: Módulos de Negocio
- **OperationsModule**: CRUD de viajes con transiciones de estado (PROGRAMADO → EN_CURSO → FINALIZADO/CANCELADO), validación de vehículo disponible.
- **MaintenanceModule**: Planes de mantenimiento, registro de mantenimientos ejecutados, gestión de alertas.
- **FinanceModule**: Registro de gastos e ingresos por viaje, resumen financiero (margen neto, margen %), cierre financiero auditado y reapertura.
- Modelos Prisma añadidos: `CategoriaGasto`, `Ingreso`, `Gasto`, `GastoFijo`, `ReglaImputacion`, `Imputacion`, `IndicadorViaje`, `CierreFinanciero`, `ReaperturaAutorizada`, `PlanMantenimiento`, `Mantenimiento`, `Alerta`, `Configuracion`.
- 20+ nuevos endpoints documentados en Swagger.

### Añadido - Fase 9: Testing y CI/CD
- Configuración de Jest con ts-jest para el backend.
- Tests unitarios para `HealthService` (2 tests) y esquemas Zod de telemetría (9 tests).
- Pipeline CI/CD con GitHub Actions: lint → typecheck → test → build → docker.
- Scripts `test`, `test:watch`, `test:cov` en `@sctf/api`.

## [0.2.0] - 2026-08-30

### Añadido
- Actualización completa del stack de frontend de Next.js 14 a **Next.js 15 App Router** con compatibilidad asíncrona de `params` en Server Components.
- Robustecimiento del cliente API para SSR con manejo seguro de fallos de conexión (`ECONNREFUSED`).
- Verificación exitosa de compilación integral mediante Turborepo para `@sctf/database`, `@sctf/api` y `@sctf/web`.

## [0.1.0] - 2026-08-30

### Añadido
- Creación del archivo `CHANGELOG.md` para registro de cambios del sistema.
- Consolidación de la Fase 2 (Database Foundation) con Prisma y validación del esquema alineado con TimescaleDB y telemetría móvil (ADR-011).
- Configuración inicial del monorepo con pnpm, Turborepo y servicios de infraestructura (Postgres/TimescaleDB + Redis).
- Definición de ramas y flujo de trabajo basado en `main` y ramas `feature/*`.
