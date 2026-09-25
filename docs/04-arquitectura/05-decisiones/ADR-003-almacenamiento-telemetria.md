# ADR-003 — Almacenamiento de telemetría

- **ID:** ADR-003
- **Fecha:** 2026-08-24 (Actualizado: 2026-08-28 — estrategia revisada a TimescaleDB tras aprobación de arquitectura MVP)
- **Estado:** ✅ Aceptada (revisada)
- **Contexto de origen:** R-007/R-012, RF-047…052, DA-004/005/007 (DA-004 resuelta: 30 s), ADR-011

## Contexto

Posiciones y mensajes GPS son datos de alta frecuencia que crecen mucho más rápido que el negocio transaccional. Con la decisión ADR-011 (smartphone como fuente MVP, frecuencia nominal **30 s**) el volumen esperado es:

- 120 posiciones/hora por dispositivo.
- ≈ 960 posiciones por viaje de 8 h.
- ≈ 96 000 posiciones/día con 100 vehículos.

Este volumen es manejable, pero además del almacenamiento se requieren de forma nativa: inserción de alta tasa, retención por tiempo, compresión histórica y consultas temporales por ventana (rutas, reconstruction, agregación por tramo).

## Decisión

**PostgreSQL 15+ + extensión TimescaleDB** con separación por naturaleza del dato:

| Tipo de dato | Motor/estructura | Ejemplos |
|---|---|---|
| **Transaccional** | PostgreSQL regular (tablas normalizadas, ACID) | Vehículos, Conductores, Viajes, Gastos, Mantenimiento |
| **Temporal** | TimescaleDB **hypertables** particionadas por tiempo (UTC) | `posiciones_telemetria`, `mensajes_telemetria`, `eventos_telemetria` |

Características de las hypertables de telemetría:

- Chunking por tiempo (candidato inicial: 1 semana por chunk; ajustable en Fase 5).
- **Compresión nativa** TimescaleDB para chunks históricos (sustituye el archivado manual).
- Retención vía política de `drop_chunks` (política exacta = DA-007).
- Inserción batch desde workers, nunca fila a fila desde HTTP.
- Dual timestamp intacto: `timestamp` (adquisición UTC) y `received_at` (recepción servidor UTC), RF-048/RES-011.

## Alternativas consideradas

| Alternativa | Por qué no (decisión final) |
|---|---|
| PostgreSQL nativo con particionado declarativo mensual | Era la decisión original (2026-08-24); se **reemplaza** por TimescaleDB que entrega chunking, compresión y retención gestionadas sin pg_partman ni jobs propios |
| NoSQL documental | Pérdida de integridad referencial con negocio (RNF-017) |
| Hypertable sin compresión | Volumen creciente con 96k posiciones/día + históricos para KPIs de desviación planificada vs real (ADR-001) |

## Consecuencias

- Dependencia de la extensión TimescaleDB en producción (Timescale Cloud preferido para hosting; PostgreSQL gestionado con extensión como alternativa).
- Compresión y retención como políticas declarativas, no jobs administrativos.
- Una sola tecnología de respaldo/restauración (todo sigue siendo PostgreSQL).
- PERF-06 (100M posiciones simuladas) se mantiene como criterio de validación de la estrategia.

## Nota — fuente móvil (ADR-011)

La ingesta sigue el pipeline cola (Redis/BullMQ) → workers → inserción batch.
El smartphone se modela como `dispositivos.tipo_fuente = MOBILE_GPS`; el volumen
nominal inicial queda fijado por DA-004 (**30 s**); VT-TELE-001 sigue pendiente.
