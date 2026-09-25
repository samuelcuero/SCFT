-- V002: Flota y Viajes
-- Vehículos, conductores, viajes
-- Ejecutar sobre: PostgreSQL 15+

BEGIN;

-- Conductores
CREATE TABLE IF NOT EXISTS conductores (
    id                   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre               VARCHAR(120) NOT NULL,
    identificacion       VARCHAR(30) NOT NULL UNIQUE,
    licencia             VARCHAR(50) NOT NULL,
    vencimiento_licencia DATE NOT NULL,
    activo               BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en            TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Vehículos
CREATE TABLE IF NOT EXISTS vehiculos (
    id                   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    placa                VARCHAR(20) NOT NULL,
    marca                VARCHAR(80) NOT NULL,
    modelo               VARCHAR(80) NOT NULL,
    tipo                 VARCHAR(40) NOT NULL,
    anio                 SMALLINT CHECK (anio BETWEEN 1950 AND 2100),
    odometro_inicial_km  NUMERIC(10,1) NOT NULL DEFAULT 0,
    odometro_actual_km   NUMERIC(12,1) NOT NULL,
    estado               VARCHAR(20) NOT NULL DEFAULT 'DISPONIBLE'
                        CHECK (estado IN ('DISPONIBLE','EN_RUTA','EN_MANTENIMIENTO','FUERA_SERVICIO')),
    conductor_id         BIGINT REFERENCES conductores(id),
    activo               BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en            TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en       TIMESTAMPTZ
);

-- RN-007: placa única entre vehículos activos
CREATE UNIQUE INDEX IF NOT EXISTS ux_vehiculos_placa_activa
    ON vehiculos (placa) WHERE activo;

-- Viajes
CREATE TABLE IF NOT EXISTS viajes (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    vehiculo_id         BIGINT NOT NULL REFERENCES vehiculos(id),
    conductor_id        BIGINT NOT NULL REFERENCES conductores(id),
    origen              VARCHAR(200) NOT NULL,
    destino             VARCHAR(200) NOT NULL,
    fecha_inicio        TIMESTAMPTZ,
    fecha_fin_prevista  TIMESTAMPTZ,
    fecha_fin_real      TIMESTAMPTZ,
    estado              VARCHAR(20) NOT NULL DEFAULT 'PROGRAMADO'
                        CHECK (estado IN ('PROGRAMADO','EN_CURSO','FINALIZADO','CANCELADO')),
    km_inicial          NUMERIC(12,1),
    km_final            NUMERIC(12,1) CHECK (km_final >= km_inicial),
    flete_bruto         NUMERIC(14,2) NOT NULL DEFAULT 0,
    cierre_financiero   TIMESTAMPTZ,
    creado_en           TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RN-023: un viaje activo por vehículo
CREATE UNIQUE INDEX IF NOT EXISTS ux_viaje_activo_por_vehiculo
    ON viajes (vehiculo_id) WHERE estado IN ('PROGRAMADO','EN_CURSO');

-- RN-015: conductor sin múltiples viajes activos
CREATE UNIQUE INDEX IF NOT EXISTS ux_viaje_activo_por_conductor
    ON viajes (conductor_id) WHERE estado IN ('PROGRAMADO','EN_CURSO');

CREATE INDEX IF NOT EXISTS ix_viajes_vehiculo ON viajes (vehiculo_id);
CREATE INDEX IF NOT EXISTS ix_viajes_conductor ON viajes (conductor_id);
CREATE INDEX IF NOT EXISTS ix_viajes_estado ON viajes (estado, fecha_inicio);

COMMIT;
