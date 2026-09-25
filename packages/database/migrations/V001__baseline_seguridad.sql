-- V001: Baseline Seguridad
-- Usuarios, roles, permisos y tablas puente
-- Ejecutar sobre: PostgreSQL 15+

BEGIN;

-- Usuarios
CREATE TABLE IF NOT EXISTS usuarios (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email           VARCHAR(255) NOT NULL UNIQUE,
    nombre          VARCHAR(120) NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    activo          BOOLEAN NOT NULL DEFAULT TRUE,
    token_recuperacion VARCHAR(255),
    token_exp       TIMESTAMPTZ,
    creado_en       TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en  TIMESTAMPTZ
);

-- Roles
CREATE TABLE IF NOT EXISTS roles (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo      VARCHAR(50) NOT NULL UNIQUE,
    nombre      VARCHAR(100) NOT NULL,
    descripcion TEXT
);

-- Permisos
CREATE TABLE IF NOT EXISTS permisos (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo      VARCHAR(100) NOT NULL UNIQUE,
    descripcion TEXT
);

-- Usuario-Rol (puente)
CREATE TABLE IF NOT EXISTS usuario_rol (
    usuario_id  BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    rol_id      BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    PRIMARY KEY (usuario_id, rol_id)
);

-- Rol-Permiso (puente)
CREATE TABLE IF NOT EXISTS rol_permiso (
    rol_id      BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permiso_id  BIGINT NOT NULL REFERENCES permisos(id) ON DELETE CASCADE,
    PRIMARY KEY (rol_id, permiso_id)
);

-- Índices
CREATE INDEX IF NOT EXISTS ix_usuario_rol_usuario ON usuario_rol (usuario_id);
CREATE INDEX IF NOT EXISTS ix_usuario_rol_rol ON usuario_rol (rol_id);
CREATE INDEX IF NOT EXISTS ix_rol_permiso_rol ON rol_permiso (rol_id);

COMMIT;
