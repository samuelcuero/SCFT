-- V003: Finanzas
-- Categorías, ingresos, gastos, gastos fijos, reglas de imputación, indicadores
-- Ejecutar sobre: PostgreSQL 15+

BEGIN;

-- Categorías de gasto
CREATE TABLE IF NOT EXISTS categorias_gasto (
    id      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre  VARCHAR(80) NOT NULL UNIQUE,
    tipo    VARCHAR(10) NOT NULL CHECK (tipo IN ('VARIABLE','FIJO')),
    activo  BOOLEAN NOT NULL DEFAULT TRUE
);

-- Ingresos
CREATE TABLE IF NOT EXISTS ingresos (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    viaje_id        BIGINT NOT NULL REFERENCES viajes(id),
    concepto        VARCHAR(80) NOT NULL,
    valor           NUMERIC(14,2) NOT NULL CHECK (valor >= 0),
    fecha_ingreso   TIMESTAMPTZ NOT NULL DEFAULT now(),
    estado          VARCHAR(20) NOT NULL DEFAULT 'REGISTRADO'
                    CHECK (estado IN ('REGISTRADO','ANULADO','AJUSTADO')),
    origen_id       BIGINT,
    creado_por      BIGINT NOT NULL REFERENCES usuarios(id),
    creado_en       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_ingresos_viaje ON ingresos (viaje_id);
CREATE INDEX IF NOT EXISTS ix_ingresos_origen ON ingresos (origen_id) WHERE origen_id IS NOT NULL;

-- Gastos (variables del viaje)
CREATE TABLE IF NOT EXISTS gastos (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    viaje_id        BIGINT NOT NULL REFERENCES viajes(id),
    categoria_id    BIGINT NOT NULL REFERENCES categorias_gasto(id),
    valor           NUMERIC(14,2) NOT NULL CHECK (valor >= 0),
    fecha_gasto     DATE NOT NULL,
    descripcion     TEXT,
    evidencia_url   TEXT,
    evidencia_ref   TEXT,
    estado          VARCHAR(20) NOT NULL DEFAULT 'REGISTRADO'
                    CHECK (estado IN ('REGISTRADO','ANULADO'))
);

CREATE INDEX IF NOT EXISTS ix_gastos_viaje ON gastos (viaje_id);

-- Gastos fijos
CREATE TABLE IF NOT EXISTS gastos_fijos (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    vehiculo_id     BIGINT REFERENCES vehiculos(id),
    categoria_id    BIGINT NOT NULL REFERENCES categorias_gasto(id),
    concepto        VARCHAR(50) NOT NULL,
    valor_periodo   NUMERIC(14,2) NOT NULL,
    periodicidad    VARCHAR(20) NOT NULL CHECK (periodicidad IN ('MENSUAL','TRIMESTRAL','ANUAL','UNICO')),
    vigente_desde   DATE NOT NULL,
    vigente_hasta   DATE,
    activo          BOOLEAN NOT NULL DEFAULT TRUE
);

-- Reglas de imputación
CREATE TABLE IF NOT EXISTS reglas_imputacion (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre      VARCHAR(100) NOT NULL,
    metodo      VARCHAR(20) NOT NULL CHECK (metodo IN ('KM','TIEMPO','N_VIAJES','UTILIZACION','PORCENTAJE')),
    parametros  JSONB,
    version     INT NOT NULL DEFAULT 1,
    activa      BOOLEAN NOT NULL DEFAULT TRUE
);

-- Imputaciones (append-only)
CREATE TABLE IF NOT EXISTS imputaciones (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    gasto_fijo_id   BIGINT NOT NULL REFERENCES gastos_fijos(id),
    regla_id        BIGINT NOT NULL REFERENCES reglas_imputacion(id),
    regla_version   INT NOT NULL,
    viaje_id        BIGINT NOT NULL REFERENCES viajes(id),
    periodo         DATE NOT NULL,
    monto_imputado  NUMERIC(14,2) NOT NULL CHECK (monto_imputado > 0),
    calculo_detalle JSONB
);

-- RN-033: no doble imputación
CREATE UNIQUE INDEX IF NOT EXISTS ux_imputacion_unica
    ON imputaciones (gasto_fijo_id, viaje_id, periodo, regla_id);

-- Indicadores de viaje (materialización)
CREATE TABLE IF NOT EXISTS indicadores_viaje (
    viaje_id            BIGINT PRIMARY KEY REFERENCES viajes(id),
    costo_total         NUMERIC(14,2),
    margen_neto         NUMERIC(14,2),
    margen_pct          NUMERIC(7,4),
    km_recorridos       NUMERIC(12,1),
    costo_km            NUMERIC(14,2),
    ingreso_km          NUMERIC(14,2),
    calculado_en        TIMESTAMPTZ,
    datos_incompletos   BOOLEAN DEFAULT FALSE
);

-- Cierres financieros
CREATE TABLE IF NOT EXISTS cierres_financieros (
    id                      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    viaje_id                BIGINT NOT NULL UNIQUE REFERENCES viajes(id),
    cerrado_por             BIGINT NOT NULL REFERENCES usuarios(id),
    cerrado_en              TIMESTAMPTZ NOT NULL DEFAULT now(),
    km_al_cierre            NUMERIC(12,1) NOT NULL,
    indicadores_snapshot    JSONB NOT NULL,
    observaciones           TEXT
);

-- Reaperturas autorizadas
CREATE TABLE IF NOT EXISTS reaperturas_autorizadas (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    cierre_id           BIGINT NOT NULL REFERENCES cierres_financieros(id),
    autorizado_por      BIGINT NOT NULL REFERENCES usuarios(id),
    autorizado_en       TIMESTAMPTZ NOT NULL DEFAULT now(),
    motivo              TEXT NOT NULL,
    campos_modificados  JSONB NOT NULL,
    recalculo_disparado BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX IF NOT EXISTS ix_reaperturas_cierre ON reaperturas_autorizadas (cierre_id);

COMMIT;
