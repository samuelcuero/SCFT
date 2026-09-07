# Estrategia de Migraciones — SCTF

> **Fase:** 05. Base de Datos
> **Versión:** 1.0
> **Entradas:** `schema.md`, `ADR-007`, `ADR-DB-001`
> **Motor de referencia:** PostgreSQL 15+

---

## 1. Propósito

Este documento define la estrategia de migraciones de base de datos para el SCTF:
- Cómo se versionan los cambios de esquema.
- Cómo se prueban antes de producción.
- Cómo se ejecutan de forma segura.
- Cómo se revierten en caso de fallo.

---

## 2. Convenciones

### 2.1 Numeración

```text
packages/database/migrations/
├── V001__baseline_seguridad.sql
├── V002__flota_viajes.sql
├── V003__finanzas.sql
├── V004__telemetria.sql
├── V005__mantenimiento_alertas.sql
├── V006__auditoria_config.sql
├── V007__integridad_vertical_slice.sql
└── R__refresh_indicadores.sql
```

- **Prefijo `V`:** Versionadas, monótonas (`V001`, `V002`, …).
- **Prefijo `R`:** Reversibles / rutinas idempotentes (opcional).
- **Separador `__`:** Doble underscore entre versión y descripción.
- **Formato:** `VNNN__descripcion_en_snake_case.sql`.

### 2.2 Reglas por script

| Regla | Detalle |
|---|---|
| **Transacción** | Todo script envuelto en `BEGIN;` / `COMMIT;` |
| **Sin DDL manual** | Nunca ejecutar DDL directo en producción |
| **Idempotencia** | Scripts deben ser re-ejecutables (usar `IF NOT EXISTS`) |
| **Naming** | `snake_case` para tablas, columnas, índices |
| **Audit columns** | Toda tabla de negocio incluye `creado_en`, `actualizado_en`, `creado_por` |
| **Borrado lógico** | `activo BOOLEAN DEFAULT TRUE` excepto append-only |

### 2.3 CI/CD Pipeline

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  Pull Request │────▶│  CI: Lint +  │────▶│  Deploy:     │
│  (migración)  │     │  Test locally │     │  Apply to DB │
└──────────────┘     └──────────────┘     └──────────────┘
                            │
                            ▼
                     ┌──────────────┐
                     │  PostgreSQL  │
                     │  15 (Docker) │
                     └──────────────┘
```

- **CI:** Cada PR ejecuta la migración contra PostgreSQL 15 en Docker.
- **Verificación RNF-043:** Se genera dump tras migración y se compara con el esperado.
- **Deploy:** Migraciones se aplican automáticamente antes del despliegue de código.

---

## 3. Scripts de Migración

### V001 — Baseline Seguridad

```sql
BEGIN;

CREATE TABLE usuarios (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email             VARCHAR(255) NOT NULL UNIQUE,
    nombre            VARCHAR(120) NOT NULL,
    password_hash     VARCHAR(255) NOT NULL,
    activo            BOOLEAN NOT NULL DEFAULT TRUE,
    token_recuperacion VARCHAR(255),
    token_exp         TIMESTAMPTZ,
    creado_en         TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en    TIMESTAMPTZ,
    creado_por        BIGINT REFERENCES usuarios(id)
);

CREATE TABLE roles (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre     VARCHAR(60) NOT NULL UNIQUE,
    activo     BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE permisos (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo      VARCHAR(80) NOT NULL UNIQUE,
    descripcion TEXT
);

CREATE TABLE usuario_rol (
    usuario_id BIGINT NOT NULL REFERENCES usuarios(id),
    rol_id     BIGINT NOT NULL REFERENCES roles(id),
    PRIMARY KEY (usuario_id, rol_id)
);

CREATE TABLE rol_permiso (
    rol_id     BIGINT NOT NULL REFERENCES roles(id),
    permiso_id BIGINT NOT NULL REFERENCES permisos(id),
    PRIMARY KEY (rol_id, permiso_id)
);

-- Datos iniciales
INSERT INTO roles (nombre) VALUES
    ('ADMIN_FLOTA'),
    ('OPERADOR_DESPACHO'),
    ('GESTOR_FINANCIERO'),
    ('CONDUCTOR'),
    ('MECANICO_TALLER');

COMMIT;
```

### V002 — Flota y Viajes

```sql
BEGIN;

CREATE TABLE conductores (
    id                     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre                 VARCHAR(120) NOT NULL,
    identificacion         VARCHAR(30) NOT NULL UNIQUE,
    licencia               VARCHAR(30) NOT NULL,
    vencimiento_licencia   DATE NOT NULL,
    telefono               VARCHAR(20),
    activo                 BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en              TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en         TIMESTAMPTZ,
    creado_por             BIGINT REFERENCES usuarios(id)
);

CREATE TABLE vehiculos (
    id                    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    placa                 VARCHAR(20) NOT NULL,
    marca                 VARCHAR(80) NOT NULL,
    modelo                VARCHAR(80) NOT NULL,
    tipo                  VARCHAR(40) NOT NULL,
    anio                  SMALLINT CHECK (anio BETWEEN 1950 AND 2100),
    odometro_inicial_km   NUMERIC(10,1) NOT NULL DEFAULT 0,
    odometro_actual_km    NUMERIC(12,1) NOT NULL,
    estado                VARCHAR(20) NOT NULL CHECK (estado IN ('DISPONIBLE','EN_RUTA','EN_MANTENIMIENTO','FUERA_SERVICIO')),
    conductor_id          BIGINT REFERENCES conductores(id),
    activo                BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en             TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en        TIMESTAMPTZ,
    creado_por            BIGINT REFERENCES usuarios(id)
);

CREATE UNIQUE INDEX ux_vehiculos_placa_activa ON vehiculos (placa) WHERE activo;

CREATE TABLE viajes (
    id                    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    vehiculo_id           BIGINT NOT NULL REFERENCES vehiculos(id),
    conductor_id          BIGINT NOT NULL REFERENCES conductores(id),
    origen                VARCHAR(200) NOT NULL,
    destino               VARCHAR(200) NOT NULL,
    fecha_inicio          TIMESTAMPTZ NOT NULL,
    fecha_fin_prevista    TIMESTAMPTZ,
    fecha_fin_real        TIMESTAMPTZ,
    estado                VARCHAR(20) NOT NULL CHECK (estado IN ('PROGRAMADO','EN_CURSO','FINALIZADO','CANCELADO')),
    km_inicial            NUMERIC(12,1) NOT NULL,
    km_final              NUMERIC(12,1) CHECK (km_final >= km_inicial),
    flete_bruto           NUMERIC(14,2) NOT NULL DEFAULT 0,
    cierre_financiero     TIMESTAMPTZ,
    activo                BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en             TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en        TIMESTAMPTZ,
    creado_por            BIGINT REFERENCES usuarios(id)
);

CREATE UNIQUE INDEX ux_viaje_activo_por_vehiculo ON viajes (vehiculo_id)
    WHERE estado IN ('PROGRAMADO','EN_CURSO');

CREATE UNIQUE INDEX ux_viaje_activo_por_conductor ON viajes (conductor_id)
    WHERE estado IN ('PROGRAMADO','EN_CURSO');

COMMIT;
```

### V003 — Finanzas

```sql
BEGIN;

CREATE TABLE categorias_gasto (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre     VARCHAR(80) NOT NULL,
    tipo       VARCHAR(10) NOT NULL CHECK (tipo IN ('VARIABLE','FIJO')),
    activo     BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE categorias_gasto ADD CONSTRAINT ux_cats_gasto_nombre UNIQUE (nombre);

CREATE TABLE gastos (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    viaje_id        BIGINT NOT NULL REFERENCES viajes(id),
    categoria_id    BIGINT NOT NULL REFERENCES categorias_gasto(id),
    valor           NUMERIC(14,2) NOT NULL CHECK (valor >= 0),
    fecha_gasto     DATE NOT NULL,
    descripcion     TEXT,
    evidencia_url   TEXT,
    evidencia_ref   TEXT,
    estado          VARCHAR(10) NOT NULL DEFAULT 'REGISTRADO' CHECK (estado IN ('REGISTRADO','ANULADO')),
    activo          BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en       TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en  TIMESTAMPTZ,
    creado_por      BIGINT REFERENCES usuarios(id)
);

CREATE TABLE gastos_fijos (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    vehiculo_id       BIGINT REFERENCES vehiculos(id),
    categoria_id      BIGINT NOT NULL REFERENCES categorias_gasto(id),
    concepto          VARCHAR(40) NOT NULL,
    valor_periodo     NUMERIC(14,2) NOT NULL CHECK (valor_periodo >= 0),
    periodicidad      VARCHAR(10) NOT NULL CHECK (periodicidad IN ('MENSUAL','TRIMESTRAL','ANUAL','UNICO')),
    vigente_desde     DATE NOT NULL,
    vigente_hasta     DATE,
    activo            BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en         TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en    TIMESTAMPTZ,
    creado_por        BIGINT REFERENCES usuarios(id)
);

CREATE TABLE reglas_imputacion (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre      VARCHAR(120) NOT NULL,
    metodo      VARCHAR(15) NOT NULL CHECK (metodo IN ('KM','TIEMPO','N_VIAJES','UTILIZACION','PORCENTAJE')),
    parametros  JSONB NOT NULL,
    version     INT NOT NULL DEFAULT 1,
    activa      BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE imputaciones (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    gasto_fijo_id   BIGINT NOT NULL REFERENCES gastos_fijos(id),
    regla_id        BIGINT NOT NULL REFERENCES reglas_imputacion(id),
    regla_version   INT NOT NULL,
    viaje_id        BIGINT NOT NULL REFERENCES viajes(id),
    periodo         DATE NOT NULL,
    monto_imputado  NUMERIC(14,2) NOT NULL CHECK (monto_imputado > 0),
    calculo_detalle JSONB,
    creado_en       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX ux_imputacion_unica ON imputaciones (gasto_fijo_id, viaje_id, periodo, regla_id);

CREATE TABLE indicadores_viaje (
    viaje_id            BIGINT PRIMARY KEY REFERENCES viajes(id),
    costo_total         NUMERIC(14,2) NOT NULL,
    margen_neto         NUMERIC(14,2) NOT NULL,
    margen_pct          NUMERIC(7,4) NOT NULL,
    km_recorridos       NUMERIC(12,1) NOT NULL,
    costo_km            NUMERIC(14,2),
    ingreso_km          NUMERIC(14,2),
    calculado_en        TIMESTAMPTZ NOT NULL,
    datos_incompletos   BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE cierres_financieros (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    viaje_id            BIGINT NOT NULL REFERENCES viajes(id),
    usuario_id          BIGINT NOT NULL REFERENCES usuarios(id),
    accion              VARCHAR(15) NOT NULL CHECK (accion IN ('CERRAR','REABRIR','MODIFICAR')),
    "timestamp"         TIMESTAMPTZ NOT NULL DEFAULT now(),
    justificacion       TEXT NOT NULL,
    valores_anteriores  JSONB,
    valores_nuevos      JSONB
);

COMMIT;
```

### V004 — Telemetría

> **Actualizado 2026-08-28 (ADR-003 revisada):** las tablas de alta frecuencia son
> **hypertables TimescaleDB** (chunking semanal, compresión y retención nativas)
> en lugar de particiones declarativas mensuales. ADR-011 aprobada: credencial de
> dispositivo (`X-Device-Key` — RF-103), campos móviles (precision, batería,
> altitud, movimiento — RF-104) e idempotencia estructural (RN-066).

```sql
BEGIN;

CREATE EXTENSION IF NOT EXISTS timescaledb;

CREATE TABLE dispositivos (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tipo_fuente     VARCHAR(20)  NOT NULL DEFAULT 'MOBILE_GPS'
                    CHECK (tipo_fuente IN ('MOBILE_GPS', 'DEDICATED_GPS')),  -- ADR-011 aprobada
    fabricante      VARCHAR(80) NOT NULL,
    modelo          VARCHAR(80),
    serie           VARCHAR(80) NOT NULL UNIQUE,
    credencial_hash VARCHAR(255) NOT NULL,  -- X-Device-Key / device token (RF-103, RNF-068)
    vehiculo_id     BIGINT UNIQUE,  -- UNIQUE WHERE activo se agrega después
    conductor_id    BIGINT REFERENCES conductores(id),  -- RF-100 (opcional)
    activo          BOOLEAN NOT NULL DEFAULT TRUE,
    last_seen_at    TIMESTAMPTZ,
    creado_en       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Hypertable de mensajes (chunk semanal por t_recepcion)
CREATE TABLE mensajes_telemetria (
    id                    BIGINT GENERATED ALWAYS AS IDENTITY,
    id_mensaje            VARCHAR(64) NOT NULL,  -- con MOBILE_GPS: derivado de deviceId + t_dispositivo (RN-066)
    dispositivo_id        BIGINT NOT NULL REFERENCES dispositivos(id),
    t_dispositivo         TIMESTAMPTZ NOT NULL,
    t_recepcion           TIMESTAMPTZ NOT NULL DEFAULT now(),
    lat                   DOUBLE PRECISION,
    lng                   DOUBLE PRECISION,
    precision_m           NUMERIC(5,1),           -- accuracy (m) — RF-104
    velocidad_kmh         NUMERIC(5,1),
    rumbo                 SMALLINT,
    altitud_m             NUMERIC(7,1),
    movimiento            BOOLEAN,
    nivel_bateria         SMALLINT CHECK (nivel_bateria BETWEEN 0 AND 100),
    odometro_reportado_km NUMERIC(12,1),          -- NULL con MOBILE_GPS (ADR-011)
    payload_original      JSONB,
    resultado             VARCHAR(20) NOT NULL DEFAULT 'VALIDO',
    motivo_rechazo        TEXT,
    PRIMARY KEY (id, t_recepcion)
);
SELECT create_hypertable('mensajes_telemetria', 't_recepcion',
                         chunk_time_interval => INTERVAL '1 week');

CREATE UNIQUE INDEX ux_msgs_id_mensaje ON mensajes_telemetria (id_mensaje);

-- Hypertable de posiciones válidas (chunk semanal por t_dispositivo)
-- PK compuesta = restricción estructural de idempotencia (RN-066/RF-102)
CREATE TABLE posiciones (
    dispositivo_id  BIGINT NOT NULL REFERENCES dispositivos(id),
    vehiculo_id     BIGINT NOT NULL REFERENCES vehiculos(id),
    lat             DOUBLE PRECISION NOT NULL,
    lng             DOUBLE PRECISION NOT NULL,
    t_dispositivo   TIMESTAMPTZ NOT NULL,
    t_recepcion     TIMESTAMPTZ NOT NULL DEFAULT now(),
    precision_m     NUMERIC(5,1),
    velocidad_kmh   NUMERIC(5,1),
    rumbo           SMALLINT,
    altitud_m       NUMERIC(7,1),
    movimiento      BOOLEAN,
    nivel_bateria   SMALLINT,
    PRIMARY KEY (dispositivo_id, t_dispositivo)
);
SELECT create_hypertable('posiciones', 't_dispositivo',
                         chunk_time_interval => INTERVAL '1 week');

CREATE INDEX ix_posiciones_vehiculo_ts ON posiciones (vehiculo_id, t_dispositivo DESC);

-- Hypertable de eventos (chunk semanal por ocurrido_en)
CREATE TABLE eventos_telemetria (
    id              BIGINT GENERATED ALWAYS AS IDENTITY,
    dispositivo_id  BIGINT NOT NULL REFERENCES dispositivos(id),
    tipo            VARCHAR(30) NOT NULL,  -- 'SIN_COMUNICACION','HUECO_TELEMETRIA','DATO_INVALIDO','REINICIO',…
    detalle         JSONB,
    ocurrido_en     TIMESTAMPTZ NOT NULL,
    creado_en       TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (id, ocurrido_en)
);
SELECT create_hypertable('eventos_telemetria', 'ocurrido_en',
                         chunk_time_interval => INTERVAL '1 week');

COMMIT;
```

### V005 — Mantenimiento y Alertas

```sql
BEGIN;

CREATE TABLE planes_mantenimiento (
    id                   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    vehiculo_id          BIGINT NOT NULL REFERENCES vehiculos(id),
    nombre_tarea         VARCHAR(120) NOT NULL,
    intervalo_km         NUMERIC(10,1),
    intervalo_dias       INT,
    umbral_alerta_pct    SMALLINT DEFAULT 80,
    activo               BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en            TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en       TIMESTAMPTZ
);

CREATE TABLE mantenimientos (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    plan_id          BIGINT NOT NULL REFERENCES planes_mantenimiento(id),
    vehiculo_id      BIGINT NOT NULL REFERENCES vehiculos(id),
    realizado_en     TIMESTAMPTZ NOT NULL,
    km_al_momento    NUMERIC(12,1) NOT NULL,
    tipo             VARCHAR(40) NOT NULL,
    observaciones    TEXT,
    registrado_por   BIGINT NOT NULL REFERENCES usuarios(id),
    creado_en        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE alertas (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tipo            VARCHAR(20) NOT NULL CHECK (tipo IN ('MANT_PROXIMO','MANT_VENCIDO','SIN_COMUNICACION','TELEMETRIA_INVALIDA')),
    entidad_tipo    VARCHAR(40),
    entidad_id      BIGINT,
    estado          VARCHAR(10) NOT NULL DEFAULT 'PENDIENTE' CHECK (estado IN ('PENDIENTE','ATENDIDA','DESCARTADA')),
    clave_dedupe    VARCHAR(200) NOT NULL,
    generada_en     TIMESTAMPTZ NOT NULL DEFAULT now(),
    atendida_en     TIMESTAMPTZ,
    atendida_por    BIGINT REFERENCES usuarios(id),
    creado_en       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX ux_alerta_activa ON alertas (clave_dedupe)
    WHERE estado = 'PENDIENTE';

COMMIT;
```

### V006 — Auditoría y Configuración

```sql
BEGIN;

CREATE TABLE auditoria (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id          BIGINT REFERENCES usuarios(id),
    fecha_hora          TIMESTAMPTZ NOT NULL DEFAULT now(),
    operacion           VARCHAR(20) NOT NULL,
    entidad_tipo        VARCHAR(40) NOT NULL,
    entidad_id          BIGINT NOT NULL,
    valores_anteriores  JSONB,
    valores_nuevos      JSONB,
    ip                  VARCHAR(45),
    correlacion_id      UUID
) PARTITION BY RANGE (fecha_hora);

CREATE TABLE auditoria_2026_09
    PARTITION OF auditoria
    FOR VALUES FROM ('2026-09-01') TO ('2026-10-01');

CREATE TABLE configuracion (
    clave           VARCHAR(100) PRIMARY KEY,
    valor           JSONB NOT NULL,
    descripcion     TEXT,
    actualizado_por BIGINT REFERENCES usuarios(id),
    actualizado_en  TIMESTAMPTZ
);

-- Datos iniciales
INSERT INTO configuracion (clave, valor, descripcion) VALUES
    ('umbral_sin_comunicacion_min', '30', 'Minutos sin comunicación antes de alerta'),
    ('politica_retencion_telemetria_meses', '6', 'Meses de retención en línea de telemetría'),
    ('regla_imputacion_activa_id', '1', 'ID de la regla de imputación vigente');

COMMIT;
```

---

## 4. Reglas de Migración

### 4.1 Antes de producir

| Paso | Acción |
|---|---|
| 1 | Ejecutar migración contra DB de desarrollo |
| 2 | Ejecutar suite de tests de integración |
| 3 | Generar dump y comparar con el esperado (RNF-043) |
| 4 | Revisar rendimiento de índices (EXPLAIN ANALYZE) |
| 5 | Validar que no hay DDL bloqueante en tablas grandes |

### 4.2 En producción

| Paso | Acción |
|---|---|
| 1 | Backup completo antes de migrar |
| 2 | Ejecutar migración con `BEGIN;` / `COMMIT;` |
| 3 | Verificar integridad (FK, CHECK, índices) |
| 4 | Monitorear rendimiento post-migración |

### 4.3 Rollback

- **V001–V006:** Cada script debe tener un script de reversión (`R__revert_V00N.sql`).
- **Hypertables:** No se revierten (`drop_chunks` es permanente).
- **Auditoría:** Siempre preservar; no eliminar datos de auditoría.

---

## 5. Mantenimiento de Hypertables (TimescaleDB)

> **Actualizado 2026-08-28 (ADR-003 revisada):** el chunking, la compresión y la
> retención son **políticas declarativas de TimescaleDB**; no se usa pg_partman
> ni jobs de creación de particiones.

### 5.1 Creación y compresión (automática)

Los chunks se crean automáticamente al insertar. La compresión se habilita tras
V004 (política referencial, ajustable en Fase de despliegue):

```sql
ALTER TABLE posiciones SET (
    timescaledb.compress,
    timescaledb.compress_segmentby = 'dispositivo_id'
);
SELECT add_compression_policy('posiciones', INTERVAL '30 days');

ALTER TABLE mensajes_telemetria SET (
    timescaledb.compress,
    timescaledb.compress_segmentby = 'dispositivo_id'
);
SELECT add_compression_policy('mensajes_telemetria', INTERVAL '14 days');
```

### 5.2 Retención (política DA-007)

```sql
-- Según política DA-007 (valores referenciales):
SELECT add_retention_policy('mensajes_telemetria', INTERVAL '6 months');
SELECT add_retention_policy('posiciones', INTERVAL '12 months');
SELECT add_retention_policy('eventos_telemetria', INTERVAL '12 months');
```

### 5.3 Monitoreo

| Métrica | Umbral | Acción |
|---|---|---|
| Tamaño de chunk (sin comprimir) | > 10 GB | Revisar compresión/retención |
| Tiempo de inserción | > 100ms batch | Optimizar índices o Worker |
| Chunks sin comprimir | > ventana de compresión | Revisar política de compresión |

---

## 6. Decisiones Relacionadas

| ADR | Decisión | Impacto en migraciones |
|---|---|---|
| ADR-003 (revisada 2026-08-28) | PostgreSQL + TimescaleDB hypertables | Define hypertables, chunking, compresión y retención nativas |
| ADR-007 | Migraciones versionadas | Define numeración y reglas |
| ADR-011 (aprobada) | Smartphone como fuente MVP + Traccar Client SDK | Define `credencial_hash` (X-Device-Key), campos móviles (RF-104) e idempotencia (RN-066) |
| ADR-DB-001 | Estrategia general de BD (con nota de revisión TimescaleDB) | Define retención, réplicas, backups |
| DA-005 | Capacidad inicial | Dimensiona chunks e índices (referencia: 30 s → ≈ 96 000 posiciones/día con 100 vehículos) |
| DA-007 | Política de retención | Define `add_retention_policy` de hypertables y particiones de auditoría |
