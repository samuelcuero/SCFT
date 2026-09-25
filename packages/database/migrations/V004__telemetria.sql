-- V004: Telemetría
-- Dispositivos, hypertables TimescaleDB (mensajes_telemetria, posiciones, eventos_telemetria)
-- Ejecutar sobre: PostgreSQL 15+ con TimescaleDB

BEGIN;

-- Extensión TimescaleDB
CREATE EXTENSION IF NOT EXISTS timescaledb;

-- Dispositivos
CREATE TABLE IF NOT EXISTS dispositivos (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tipo_fuente     VARCHAR(30) NOT NULL DEFAULT 'MOBILE_GPS'
                    CHECK (tipo_fuente IN ('MOBILE_GPS','DEDICATED_GPS')),
    fabricante      VARCHAR(50) NOT NULL DEFAULT 'SCTF',
    modelo          VARCHAR(50) NOT NULL DEFAULT 'Mobile App',
    serie           VARCHAR(100) NOT NULL UNIQUE,
    credencial_hash VARCHAR(255) NOT NULL,
    activo          BOOLEAN NOT NULL DEFAULT TRUE,
    vehiculo_id     BIGINT UNIQUE REFERENCES vehiculos(id),
    conductor_id    BIGINT UNIQUE REFERENCES conductores(id),
    last_seen_at    TIMESTAMPTZ,
    creado_en       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Mensajes de telemetría (hypertable)
CREATE TABLE IF NOT EXISTS mensajes_telemetria (
    id                      BIGSERIAL,
    id_mensaje              VARCHAR(64) NOT NULL,
    dispositivo_id          BIGINT NOT NULL REFERENCES dispositivos(id),
    t_dispositivo           TIMESTAMPTZ NOT NULL,
    t_recepcion             TIMESTAMPTZ NOT NULL DEFAULT now(),
    lat                     DOUBLE PRECISION CHECK (lat BETWEEN -90 AND 90),
    lng                     DOUBLE PRECISION CHECK (lng BETWEEN -180 AND 180),
    precision_m             NUMERIC(5,1),
    velocidad_kmh           NUMERIC(5,1),
    rumbo                   SMALLINT,
    altitud_m               NUMERIC(7,1),
    movimiento              BOOLEAN,
    nivel_bateria           SMALLINT CHECK (nivel_bateria BETWEEN 0 AND 100),
    odometro_reportado_km   NUMERIC(12,1),
    payload_original        JSONB,
    resultado               VARCHAR(20) NOT NULL DEFAULT 'VALIDO'
                            CHECK (resultado IN ('VALIDO','DUPLICADO','INVALIDO','FUERA_SECUENCIA','ATRASADO')),
    motivo_rechazo          TEXT,
    PRIMARY KEY (id, t_recepcion)
);

-- Hypertable: mensajes_telemetria (chunk semanal)
SELECT create_hypertable('mensajes_telemetria', 't_recepcion',
                         chunk_time_interval => INTERVAL '1 week',
                         migrate_data => TRUE,
                         if_not_exists => TRUE);

-- Índice de idempotencia (id_mensaje + t_recepcion)
CREATE UNIQUE INDEX IF NOT EXISTS ux_msgs_id_mensaje
    ON mensajes_telemetria (id_mensaje, t_recepcion);

CREATE INDEX IF NOT EXISTS ix_msgs_dispositivo
    ON mensajes_telemetria (dispositivo_id, t_recepcion DESC);

-- Posiciones (hypertable, solo mensajes válidos)
CREATE TABLE IF NOT EXISTS posiciones (
    dispositivo_id      BIGINT NOT NULL REFERENCES dispositivos(id),
    vehiculo_id         BIGINT NOT NULL REFERENCES vehiculos(id),
    t_dispositivo       TIMESTAMPTZ NOT NULL,
    t_recepcion         TIMESTAMPTZ NOT NULL DEFAULT now(),
    lat                 DOUBLE PRECISION NOT NULL,
    lng                 DOUBLE PRECISION NOT NULL,
    precision_m         NUMERIC(5,1) NOT NULL,
    velocidad_kmh       NUMERIC(5,1),
    rumbo               SMALLINT,
    altitud_m           NUMERIC(7,1),
    movimiento          BOOLEAN,
    nivel_bateria       SMALLINT,
    PRIMARY KEY (dispositivo_id, t_dispositivo)
);

-- Hypertable: posiciones (chunk semanal)
SELECT create_hypertable('posiciones', 't_dispositivo',
                         chunk_time_interval => INTERVAL '1 week',
                         migrate_data => TRUE,
                         if_not_exists => TRUE);

CREATE INDEX IF NOT EXISTS ix_posiciones_vehiculo
    ON posiciones (vehiculo_id, t_dispositivo DESC);

-- Eventos de telemetría (hypertable)
CREATE TABLE IF NOT EXISTS eventos_telemetria (
    id              BIGSERIAL,
    dispositivo_id  BIGINT NOT NULL REFERENCES dispositivos(id),
    tipo            VARCHAR(50) NOT NULL,
    detalle         JSONB,
    ocurrido_en     TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (id, ocurrido_en)
);

SELECT create_hypertable('eventos_telemetria', 'ocurrido_en',
                         chunk_time_interval => INTERVAL '1 week',
                         migrate_data => TRUE,
                         if_not_exists => TRUE);

CREATE INDEX IF NOT EXISTS ix_eventos_dispositivo
    ON eventos_telemetria (dispositivo_id, ocurrido_en DESC);

-- Kilometraje fuentes
CREATE TABLE IF NOT EXISTS kilometraje_fuentes (
    id                      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    vehiculo_id             BIGINT NOT NULL REFERENCES vehiculos(id),
    fuente                  VARCHAR(20) NOT NULL
                            CHECK (fuente IN ('ODOMETRO','GPS_CALCULADO','DISPOSITIVO','MANUAL')),
    valor_km                NUMERIC(12,1) NOT NULL,
    timestamp_fuente        TIMESTAMPTZ NOT NULL,
    prioridad               SMALLINT NOT NULL DEFAULT 10,
    mensaje_telemetria_id   BIGINT,
    creado_en               TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_km_fuente_vehiculo_ts
    ON kilometraje_fuentes (vehiculo_id, fuente, timestamp_fuente);

CREATE INDEX IF NOT EXISTS ix_km_fuente_vehiculo_prioridad
    ON kilometraje_fuentes (vehiculo_id, prioridad, timestamp_fuente DESC);

-- Conciliaciones de kilometraje
CREATE TABLE IF NOT EXISTS conciliaciones_km (
    id                      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    vehiculo_id             BIGINT NOT NULL REFERENCES vehiculos(id),
    fecha_conciliacion      TIMESTAMPTZ NOT NULL DEFAULT now(),
    km_oficial_anterior     NUMERIC(12,1) NOT NULL,
    km_oficial_nuevo        NUMERIC(12,1) NOT NULL,
    fuentes_consideradas    JSONB NOT NULL,
    regla_aplicada          VARCHAR(50) NOT NULL,
    discrepancia_km         NUMERIC(12,1),
    resuelto_por            BIGINT NOT NULL REFERENCES usuarios(id),
    observaciones           TEXT
);

CREATE INDEX IF NOT EXISTS ix_conciliaciones_vehiculo_fecha
    ON conciliaciones_km (vehiculo_id, fecha_conciliacion DESC);

COMMIT;
