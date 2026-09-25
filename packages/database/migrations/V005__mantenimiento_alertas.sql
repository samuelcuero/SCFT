-- V005: Mantenimiento y Alertas
-- Planes de mantenimiento, mantenimientos, alertas
-- Ejecutar sobre: PostgreSQL 15+

BEGIN;

-- Planes de mantenimiento
CREATE TABLE IF NOT EXISTS planes_mantenimiento (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    vehiculo_id         BIGINT NOT NULL REFERENCES vehiculos(id),
    nombre_tarea        VARCHAR(120) NOT NULL,
    intervalo_km        NUMERIC(10,1),
    intervalo_dias      INT,
    umbral_alerta_pct   SMALLINT DEFAULT 80,
    activo              BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX IF NOT EXISTS ix_planes_vehiculo ON planes_mantenimiento (vehiculo_id);

-- Mantenimientos (historial inmutable)
CREATE TABLE IF NOT EXISTS mantenimientos (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    plan_id         BIGINT NOT NULL REFERENCES planes_mantenimiento(id),
    vehiculo_id     BIGINT NOT NULL REFERENCES vehiculos(id),
    realizado_en    TIMESTAMPTZ NOT NULL DEFAULT now(),
    km_al_momento   NUMERIC(12,1) NOT NULL,
    tipo            VARCHAR(50),
    observaciones   TEXT,
    registrado_por  BIGINT NOT NULL REFERENCES usuarios(id)
);

CREATE INDEX IF NOT EXISTS ix_mantenimientos_vehiculo ON mantenimientos (vehiculo_id, realizado_en DESC);
CREATE INDEX IF NOT EXISTS ix_mantenimientos_plan ON mantenimientos (plan_id);

-- Alertas
CREATE TABLE IF NOT EXISTS alertas (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tipo            VARCHAR(30) NOT NULL
                    CHECK (tipo IN ('MANT_PROXIMO','MANT_VENCIDO','SIN_COMUNICACION','TELEMETRIA_INVALIDA')),
    entidad_tipo    VARCHAR(50) NOT NULL,
    entidad_id      BIGINT NOT NULL,
    estado          VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE'
                    CHECK (estado IN ('PENDIENTE','ATENDIDA','DESCARTADA')),
    clave_dedupe    VARCHAR(200) NOT NULL,
    generada_en     TIMESTAMPTZ NOT NULL DEFAULT now(),
    atendida_en     TIMESTAMPTZ,
    atendida_por    BIGINT REFERENCES usuarios(id)
);

-- RN-052: evita duplicados de una misma condición activa
CREATE UNIQUE INDEX IF NOT EXISTS ux_alerta_activa
    ON alertas (clave_dedupe) WHERE estado = 'PENDIENTE';

CREATE INDEX IF NOT EXISTS ix_alertas_entidad ON alertas (entidad_tipo, entidad_id);
CREATE INDEX IF NOT EXISTS ix_alertas_estado ON alertas (estado, generada_en DESC);

COMMIT;
