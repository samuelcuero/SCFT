# ADR-DB-001 — Estrategia general de base de datos

- **ID:** ADR-DB-001
- **Fecha:** 2026-08-26
- **Estado:** 🔶 Propuesta (parcialmente revisada — ver nota 2026-08-28)
- **Contexto de origen:** DA-005, DA-010, schema.md, architecture-overview.md

> **Nota de revisión (2026-08-28):** con la aprobación de la arquitectura MVP
> (ADR-011) y la revisión de **ADR-003**, los datos temporales de telemetría se
> almacenan en **TimescaleDB hypertables** (chunking, compresión y retención
> nativas), no en particionado declarativo con pg_partman. La alternativa
> "TimescaleDB" de la tabla de más abajo queda **superada por ADR-003
> (revisada)**. El resto de esta decisión (motor PostgreSQL 15+, índices,
> réplica, backups, retención por tabla, acceso desde la aplicación) permanece
> vigente, entendiéndose que las políticas de partición/archivo de las tablas
> temporales se materializan mediante chunking + `drop_chunks` de TimescaleDB.

## Contexto

El SCTF requiere una estrategia de persistencia que soporte:
1. **Transacciones ACID** para finanzas, viajes y configuración.
2. **Alta frecuencia de escritura** para telemetría (mensajes GPS/segundo).
3. **Consultas geoespaciales** para posiciones de vehículos en mapa.
4. **Escalabilidad de lectura** para reporting y dashboards.
5. **Retención de datos** con cumplimiento normativo y archivado.

Las decisiones existentes (ADR-003, ADR-004, ADR-007) cubren aspectos específicos
(particionado, estilo arquitectónico, migraciones). Este ADR define la estrategia
general de base de datos.

## Decisión propuesta

### 1. Motor de base de datos

**PostgreSQL 15+** como motor principal para todas las capas:

| Capa | Justificación |
|---|---|
| OLTP (viajes, finanzas, config) | ACID completo, integridad referencial, índices parciales únicos |
| Telemetría (mensajes, posiciones) | Particionado nativo por rangos (ADR-003), BRIN para temporal |
| Auditoría | Append-only con índices BTREE |

> **No se usa** separación OLTP/OLAP en V1. Si el reporting crece, se evaluará
> réplica de lectura o materialized views (DA-010).

### 2. Estrategia de particionado

| Tabla | Estrategia | Partición | Justificación |
|---|---|---|---|
| `mensajes_telemetria` | RANGE por `t_recepcion` | Mensual | ADR-003, alta frecuencia escritura |
| `posiciones` | RANGE por `t_dispositivo` | Mensual | Solo mensajes VÁLIDOS |
| `eventos_telemetria` | RANGE por `ocurrido_en` | Mensual | Consistencia con mensajería |
| `auditoria` | RANGE por `fecha_hora` | Mensual | Retención/archivado (DA-007) |

**Automatización:** pg_partman o job mensual crea particiones futuras (DA-005).

### 3. Estrategia de índices

| Tipo | Uso | Ejemplo |
|---|---|---|
| **BTREE** | Consultas por equidad/rango | `viajes (vehiculo_id, estado)` |
| **Parcial único** | Restricciones de negocio | `ux_viaje_activo_por_vehiculo WHERE estado IN (...)` |
| **BRIN** | Columnas temporales en particiones | `posiciones (t_dispositivo)` |
| **GIST** | Consultas geoespaciales (si se requieren) | `posiciones USING GIST (geografia)` |

### 4. Estrategia de réplicas (V1)

```
┌─────────────────────────────────────┐
│         PostgreSQL Primary          │
│  (escritura: todo el sistema)       │
└──────────────┬──────────────────────┘
               │ Streaming replication
┌──────────────▼──────────────────────┐
│       PostgreSQL Replica (solo lectura)│
│  (reporting, dashboards, consultas)   │
└─────────────────────────────────────┘
```

- **V1:** Sin réplica (una sola instancia, evaluar bajo carga).
- **Si PERF-01/02 muestra cuello de botella de lectura:** Activar réplica.
- **Réplica:** Solo lectura; escritura siempre en primary.

### 5. Estrategia de retención

| Tabla | Retención | Acción |
|---|---|---|
| `mensajes_telemetria` | 6 meses en línea | `DROP PARTITION` mensual (ADR-003) |
| `posiciones` | 12 meses en línea | `DROP PARTITION` mensual |
| `eventos_telemetria` | 12 meses en línea | `DROP PARTITION` mensual |
| `auditoria` | 36 meses en línea | `DROP PARTITION` mensual; archivar a S3 |
| Resto | Sin retención | Borrado lógico (`activo = FALSE`) |

> **DA-007:** La política exacta de retención (meses, archivado) se cierra en ADR-003.

### 6. Estrategia de backup

| Tipo | Frecuencia | Retención |
|---|---|---|
| **Full backup** | Diario | 30 días |
| **WAL archiving** | Continuo | Point-in-time recovery |
| **Dump lógico** | Semanal | 90 días (cumplimiento RNF-043) |

### 7. Acceso desde la aplicación

```
Application Services / Domain Services
         │
         ▼
    Repository Layer (interfaces)
         │
         ▼
    ORM / Query Builder (SQL directo para telemetría)
         │
         ▼
    Connection Pool (PgBouncer o nativo)
         │
         ▼
    PostgreSQL Primary
```

- **Repository pattern:** Cada Bounded Context expone interfaces de acceso a datos.
- **Sin ORM para telemetría:** Inserción batch con `COPY` o `INSERT` directo para máximo rendimiento.
- **Transacciones:** ACID para finanzas/viajes; batch sin transacción para telemetría.

## Consecuencias

- PostgreSQL 15+ como dependencia técnica fuerte (ADR-003).
- Particionado manual o automatizado (pg_partman) para tablas de alta frecuencia.
- Índices parciales únicos son críticos para restricciones de negocio (sin ellos, la lógica debe ser en aplicación).
- Réplica de lectura es opcional pero anticipada en el diseño.

## Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| TimescaleDB (extensión) | ADR-003 ya define PostgreSQL nativo con particionado; TimescaleDB añade complejidad innecesaria para V1 |
| MongoDB para telemetría | Rompe integridad referencial; dos motores = dos operaciones |
| MySQL/MariaDB | Sin particionado por rangos nativo; sin BRIN; sin GIST geoespacial |

---

## Checklist de implementación

- [ ] Tabla `cierres_financieros` en migración BD.
- [ ] Índices parciales únicos verificados (schema.md §3.2).
- [ ] Particiones futuras automatizadas (pg_partman o job).
- [ ] Réplica de lectura evaluada tras PERF-01/02.
- [ ] Backup Full + WAL archiving configurados.
- [ ] Connection pool dimensionado (DA-005).