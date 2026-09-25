-- V007: integridad del vertical slice y deduplicación durable de telemetría.
BEGIN;

CREATE UNIQUE INDEX IF NOT EXISTS ux_vehiculos_placa_normalizada
    ON vehiculos (upper(trim(placa)));

CREATE TABLE IF NOT EXISTS claves_ingesta_telemetria (
    id_mensaje      VARCHAR(64) PRIMARY KEY,
    dispositivo_id BIGINT NOT NULL REFERENCES dispositivos(id),
    creado_en       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_claves_ingesta_dispositivo
    ON claves_ingesta_telemetria (dispositivo_id, creado_en DESC);

CREATE UNIQUE INDEX IF NOT EXISTS ux_dispositivos_credencial_hash
    ON dispositivos (credencial_hash);

ALTER TABLE vehiculos
    DROP CONSTRAINT IF EXISTS ck_vehiculos_estado,
    ADD CONSTRAINT ck_vehiculos_estado
      CHECK (estado IN ('DISPONIBLE','EN_RUTA','EN_MANTENIMIENTO','FUERA_SERVICIO')),
    DROP CONSTRAINT IF EXISTS ck_vehiculos_odometro,
    ADD CONSTRAINT ck_vehiculos_odometro
      CHECK (odometro_inicial_km >= 0 AND odometro_actual_km >= odometro_inicial_km);

ALTER TABLE viajes
    DROP CONSTRAINT IF EXISTS ck_viajes_estado,
    ADD CONSTRAINT ck_viajes_estado
      CHECK (estado IN ('PROGRAMADO','EN_CURSO','FINALIZADO','CANCELADO')),
    DROP CONSTRAINT IF EXISTS ck_viajes_km,
    ADD CONSTRAINT ck_viajes_km
      CHECK (km_inicial >= 0 AND (km_final IS NULL OR km_final >= km_inicial)),
    DROP CONSTRAINT IF EXISTS ck_viajes_flete,
    ADD CONSTRAINT ck_viajes_flete CHECK (flete_bruto >= 0);

COMMIT;
