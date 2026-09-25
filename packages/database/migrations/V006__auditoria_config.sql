-- V006: Auditoría y Configuración
-- Tabla de auditoría append-only y tabla de configuración
-- Ejecutar sobre: PostgreSQL 15+

BEGIN;

-- Auditoría (append-only, sin UPDATE/DELETE por permisos)
CREATE TABLE IF NOT EXISTS auditoria (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id          BIGINT NOT NULL REFERENCES usuarios(id),
    fecha_hora          TIMESTAMPTZ NOT NULL DEFAULT now(),
    operacion           VARCHAR(50) NOT NULL,
    entidad_tipo        VARCHAR(50) NOT NULL,
    entidad_id          BIGINT NOT NULL,
    valores_anteriores  JSONB,
    valores_nuevos      JSONB,
    ip                  VARCHAR(45),
    correlacion_id      VARCHAR(64)
);

CREATE INDEX IF NOT EXISTS ix_auditoria_entidad ON auditoria (entidad_tipo, entidad_id);
CREATE INDEX IF NOT EXISTS ix_auditoria_usuario ON auditoria (usuario_id, fecha_hora DESC);
CREATE INDEX IF NOT EXISTS ix_auditoria_fecha ON auditoria (fecha_hora DESC);

-- Configuración del sistema
CREATE TABLE IF NOT EXISTS configuracion (
    clave           VARCHAR(100) PRIMARY KEY,
    valor           JSONB NOT NULL,
    descripcion     TEXT,
    actualizado_por BIGINT REFERENCES usuarios(id),
    actualizado_en  TIMESTAMPTZ
);

-- Configuración inicial
INSERT INTO configuracion (clave, valor, descripcion) VALUES
    ('telemetria.intervalo_s', '30', 'Frecuencia nominal de telemetría en segundos (DA-004)'),
    ('telemetria.precision_max_m', '50', 'Precisión GPS máxima aceptable en metros (RF-105)'),
    ('telemetria.velocidad_max_kmh', '160', 'Velocidad máxima aceptable en km/h (RF-105)'),
    ('telemetria.salto_max_km', '5', 'Distancia máxima entre posiciones consecutivas en km (RF-105)'),
    ('retencion.telemetria_meses', '12', 'Meses de retención de datos de telemetría (DA-007)'),
    ('retencion.auditoria_meses', '24', 'Meses de retención de registros de auditoría')
ON CONFLICT (clave) DO NOTHING;

COMMIT;
