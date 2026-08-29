# schema.md: SCTF — Modelo de Base de Datos

> **Fase:** 05. Base de Datos
> **Versión:** 2.1 — Actualizado 2026-08-28 (arquitectura MVP aprobada: ADR-011, DA-004/012 resueltas; ADR-003 revisada → TimescaleDB)
> **Entradas:** `domain-model.md`, `01-requerimientos/` (RN-001…RN-066, RF-095…RF-107), `architecture-overview.md` (ADR-003/007/011)
> **Motor de referencia:** PostgreSQL 15+ + extensión **TimescaleDB** para datos temporales (ADR-003 revisada). Datos transaccionales en PostgreSQL regular.

---

## 1. Convenciones generales

- Nombres en `snake_case`, tablas en plural, PK `id BIGINT GENERATED ALWAYS AS IDENTITY`.
- Trazabilidad base en toda tabla de negocio: `creado_en TIMESTAMPTZ NOT NULL DEFAULT now()`, `actualizado_en TIMESTAMPTZ`, `creado_por BIGINT REFERENCES usuarios(id)` (RNF-020).
- Borrado lógico (`activo BOOLEAN NOT NULL DEFAULT TRUE`) salvo tablas append-only (auditoría, telemetría, imputaciones) — RES-010.
- Dinero: `NUMERIC(14,2)`; porcentajes `NUMERIC(7,4)`; nunca `FLOAT` para dinero (RNF-018).
- Zona de alta frecuencia como **hypertables TimescaleDB** (chunking semanal, compresión y retención nativas): `posiciones`, `mensajes_telemetria`, `eventos_telemetria` (ADR-003 revisada). Timestamps siempre en **UTC**.

---

## 2. Diagrama ERD

```mermaid
erDiagram
    usuarios ||--o{ usuario_rol : tiene
    roles ||--o{ usuario_rol : asigna
    roles ||--o{ rol_permiso : posee
    permisos ||--o{ rol_permiso : compone

    vehiculos ||--o{ viajes : "realiza"
    conductores ||--o{ viajes : "opera"
    vehiculos ||--o| dispositivos : "equipado con"
    conductores |o--o| dispositivos : "asociado a (RF-100)"
    dispositivos ||--o{ mensajes_telemetria : "emite"
    mensajes_telemetria ||--o| posiciones : "deriva"
    dispositivos ||--o{ eventos_telemetria : "genera"
    vehiculos ||--o{ posiciones : "ubica"

    viajes ||--o{ ingresos : "cobra"
    viajes ||--o{ gastos : "incurre"
    categorias_gasto ||--o{ gastos : clasifica
    vehiculos ||--o{ gastos_fijos : "soporta"
    gastos_fijos ||--o{ imputaciones : "se distribuye"
    reglas_imputacion ||--o{ imputaciones : aplica
    viajes ||--o{ imputaciones : recibe
    viajes ||--o| indicadores_viaje : "resume"

    vehiculos ||--o{ planes_mantenimiento : programa
    planes_mantenimiento ||--o{ mantenimientos : dispara
    alertas }o--|| vehiculos : referencia

    usuarios ||--o{ auditoria : registra
    vehiculos ||--o{ kilometraje_fuentes : "reporta"
    kilometraje_fuentes ||--o{ conciliaciones_km : "genera"
    viajes ||--o| cierres_financieros : "cierra"
    cierres_financieros ||--o{ reaperturas_autorizadas : "reabre"
```

> Nota: `alertas` referencia vehículo de forma opcional-polimórfica (`entidad_tipo`, `entidad_id`) porque puede originarse también de telemetría o finanzas (RF-070).

---

## 3. Diccionario de datos

### 3.1 Seguridad y acceso (RF-001…RF-007)

**usuarios**
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | RN-001 |
| email | VARCHAR(255) | UNIQUE NOT NULL | identificación de acceso |
| nombre | VARCHAR(120) | NOT NULL | |
| password_hash | VARCHAR(255) | NOT NULL | argon2/bcrypt — RNF-012 |
| activo | BOOLEAN | NOT NULL DEFAULT TRUE | RN-002 |
| token_recuperacion / token_exp | VARCHAR / TIMESTAMPTZ | NULLABLE | RF-003 |

**roles**, **permisos**, **usuario_rol**, **rol_permiso**: tablas puente estándar; `permisos.codigo` único (`viajes.crear`, `gastos.aprobar`, …) — RF-005/006. Roles de usuario finales (RN-004): `ADMIN_FLOTA`, `OPERADOR_DESPACHO` (incluye Mantenimiento y Finanzas), `MECANICO_TALLER` (opcional). El Conductor NO es rol.

### 3.2 Flota y viajes (RF-008…RF-024)

**vehiculos**
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | RF-009 |
| placa | VARCHAR(20) | UNIQUE parcial `WHERE activo` | RN-007 |
| marca, modelo | VARCHAR(80) | NOT NULL | RF-008 |
| tipo | VARCHAR(40) | NOT NULL | catálogo configurable |
| anio | SMALLINT | CHECK entre 1950–2100 | |
| odometro_inicial_km | NUMERIC(10,1) | NOT NULL DEFAULT 0 | RF-008 |
| odometro_actual_km | NUMERIC(12,1) | NOT NULL | actualizado solo por worker validado (RF-050) |
| estado | VARCHAR(20) | CHECK IN ('DISPONIBLE','EN_RUTA','EN_MANTENIMIENTO','FUERA_SERVICIO') | RN-008/009 |
| conductor_id | BIGINT FK conductores | NULLABLE | RF-015/RF-018 |

**conductores** (RF-016/017): `id`, `nombre`, `identificacion` UNIQUE, `licencia`, `vencimiento_licencia`, `activo` (RN-014), contacto.

**viajes**
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | |
| vehiculo_id | BIGINT FK | NOT NULL | RN-017 |
| conductor_id | BIGINT FK | NOT NULL | RN-018 |
| origen / destino | VARCHAR(200) | NOT NULL | RF-020 |
| fecha_inicio / fecha_fin_prevista / fecha_fin_real | TIMESTAMPTZ | | RF-020 |
| estado | VARCHAR(20) | CHECK IN ('PROGRAMADO','EN_CURSO','FINALIZADO','CANCELADO') | RF-021 |
| km_inicial / km_final | NUMERIC(12,1) | CHECK (`km_final >= km_inicial`) | cierre operativo §27 análisis |
| flete_bruto | NUMERIC(14,2) | NOT NULL DEFAULT 0 | RF-025/RN-024 |
| cierre_financiero | TIMESTAMPTZ | NULLABLE | DA-008 (RN-054) |

Restricciones de negocio duras:
```sql
-- RN-007: placa única entre vehículos activos
CREATE UNIQUE INDEX ux_vehiculos_placa_activa ON vehiculos (placa) WHERE activo;

-- RN-023 / RES-006: un viaje activo por vehículo
CREATE UNIQUE INDEX ux_viaje_activo_por_vehiculo ON viajes (vehiculo_id)
WHERE estado IN ('PROGRAMADO','EN_CURSO');

-- RN-015: conductor sin múltiples viajes activos (si configuración no lo permite)
CREATE UNIQUE INDEX ux_viaje_activo_por_conductor ON viajes (conductor_id)
WHERE estado IN ('PROGRAMADO','EN_CURSO');
```

Transiciones de estado (RN-019…RN-023) se aplican en capa de aplicación con bloqueo pesimista (`SELECT … FOR UPDATE`) sobre el vehículo para evitar carreras.

### 3.3 Finanzas (RF-025…RF-044, RN-024…RN-037)

**categorias_gasto**: `id`, `nombre` UNIQUE, `tipo` CHECK IN ('VARIABLE','FIJO'), `activo`.

**ingresos** (RF-025, RN-024, RN-056 — trazabilidad de ajustes post-cierre)
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | |
| viaje_id | BIGINT FK | NOT NULL | RN-017 |
| concepto | VARCHAR(80) | NOT NULL | 'FLETE_BRUTO', 'AJUSTE', 'OTRO' |
| valor | NUMERIC(14,2) | CHECK (valor >= 0) | RN-024 |
| fecha_ingreso | TIMESTAMPTZ | NOT NULL DEFAULT now() | |
| estado | VARCHAR(20) | CHECK IN ('REGISTRADO','ANULADO','AJUSTADO') | borrado lógico auditable |
| origen_id | BIGINT | NULLABLE | FK a ingreso original si es ajuste |
| creado_por | BIGINT FK usuarios | NOT NULL | RNF-020 |
| creado_en | TIMESTAMPTZ | NOT NULL DEFAULT now() | |

```sql
CREATE INDEX ix_ingresos_viaje ON ingresos (viaje_id);
CREATE INDEX ix_ingresos_origen ON ingresos (origen_id) WHERE origen_id IS NOT NULL;
```

**gastos** (variables del viaje)
| Columna | Tipo | Notas |
|---|---|---|
| id | BIGINT PK | |
| viaje_id | FK viajes NOT NULL | RN-025 |
| categoria_id | FK categorias_gasto NOT NULL | RF-029 |
| valor | NUMERIC(14,2) CHECK (valor >= 0) | RN-029; reversos como registros de ajuste vinculados |
| fecha_gasto | DATE NOT NULL | RF-030 |
| descripcion | TEXT | |
| evidencia_url / evidencia_ref | TEXT | RF-031 |
| estado | ('REGISTRADO','ANULADO') | borrado lógico auditable — RF-033 |

**gastos_fijos** (RF-034…036): `id`, `vehiculo_id` FK nullable (NULL = flota general), `categoria_id`, `concepto` ('SEGURO','IMPUESTO','DEPRECIACION',…), `valor_periodo NUMERIC(14,2)`, `periodicidad` CHECK IN ('MENSUAL','TRIMESTRAL','ANUAL','UNICO'), `vigente_desde DATE`, `vigente_hasta DATE NULL` (RN-031), `activo`.

**reglas_imputacion** (RN-030/032): `id`, `nombre`, `metodo` CHECK IN ('KM','TIEMPO','N_VIAJES','UTILIZACION','PORCENTAJE'), `parametros JSONB`, `version INT`, `activa`. El método definitivo es DA-003; el esquema ya soporta cualquiera.

**imputaciones** (append-only, RF-037)
| Columna | Tipo | Notas |
|---|---|---|
| id | BIGINT PK | |
| gasto_fijo_id | FK NOT NULL | origen |
| regla_id + regla_version | FK + INT | trazabilidad ADR-002 |
| viaje_id | FK NOT NULL | destino |
| periodo | DATE NOT NULL | mes de imputación |
| monto_imputado | NUMERIC(14,2) CHECK (> 0) | |
| calculo_detalle JSONB | | reconstrucción RNF-018 |

```sql
-- RN-033: no doble imputación
CREATE UNIQUE INDEX ux_imputacion_unica
ON imputaciones (gasto_fijo_id, viaje_id, periodo, regla_id);
```

**indicadores_viaje** (materialización recalculable, RF-039…044): `viaje_id PK/FK`, `costo_total`, `margen_neto`, `margen_pct`, `km_recorridos`, `costo_km`, `ingreso_km`, `calculado_en`, `datos_incompletos BOOLEAN` (RF “criterio de consistencia”: indicadores dependientes de kilometraje ausente se marcan, RN-037).

**cierres_financieros** (DA-008/009, RN-054/055/056 — cierre y reapertura auditada)
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | |
| viaje_id | BIGINT FK | NOT NULL UNIQUE | un cierre por viaje |
| cerrado_por | BIGINT FK usuarios | NOT NULL | RN-054 |
| cerrado_en | TIMESTAMPTZ | NOT NULL DEFAULT now() | |
| km_al_cierre | NUMERIC(12,1) | NOT NULL | snapshot odometro_actual_km |
| indicadores_snapshot JSONB | NOT NULL | indicadores_viaje al momento |
| observaciones | TEXT | | |

**reaperturas_autorizadas** (DA-009, RN-055/056 — corrección post-cierre)
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | |
| cierre_id | BIGINT FK | NOT NULL | REFERENCES cierres_financieros(id) |
| autorizado_por | BIGINT FK usuarios | NOT NULL | rol ADMIN_FLOTA o OPERADOR_DESPACHO |
| autorizado_en | TIMESTAMPTZ | NOT NULL DEFAULT now() | |
| motivo | TEXT | NOT NULL | justificación obligatoria |
| campos_modificados JSONB | NOT NULL | lista de campos y valores nuevos |
| recalculo_disparado | BOOLEAN | NOT NULL DEFAULT TRUE | RN-056 |

```sql
CREATE INDEX ix_reaperturas_cierre ON reaperturas_autorizadas (cierre_id);
CREATE INDEX ix_reaperturas_autorizado_por ON reaperturas_autorizadas (autorizado_por, autorizado_en DESC);
```

### 3.4 Telemetría (RF-045…RF-052, RF-088, RF-095…RF-107, RN-038…RN-044, RN-059…RN-066, ADR-011 aprobada)

**dispositivos**
| Columna | Tipo | Notas |
|---|---|---|
| id | BIGINT PK | |
| tipo_fuente | CHECK IN ('MOBILE_GPS','DEDICATED_GPS') | **NOT NULL DEFAULT 'MOBILE_GPS'** — fuente de telemetría (ADR-011 aprobada; MVP: smartphone del conductor) |
| fabricante / modelo / serie | VARCHAR | serie UNIQUE — SUP-002; con MOBILE_GPS: 'SCTF' / 'Mobile App' |
| credencial_hash | VARCHAR(255) | autenticación ingesta (`X-Device-Key` / device token — RF-103); rotable y revocable sin afectar otros dispositivos (RNF-068) |
| activo | BOOLEAN | RF-088 |
| vehiculo_id | FK UNIQUE WHERE activo | RN-038/RN-062 (un dispositivo ↔ un vehículo) |
| conductor_id | FK conductores NULLABLE | RF-100 — asociación opcional cuando aplique |
| last_seen_at | TIMESTAMPTZ | detector RF-057 y RF-101 |

> Alta/cambio/baja de asociación dispositivo-vehículo (incluida reasignación con viaje activo — RN-064) se registra en `auditoria` (`entidad_tipo = 'dispositivo'`) — RF-107.

**mensajes_telemetria** — HYPERTABLE (chunk por `t_recepcion`)
| Columna | Tipo | Notas |
|---|---|---|
| id | BIGINT IDENTITY | técnico |
| id_mensaje | UUID o VARCHAR(64) | **UNIQUE GLOBAL** — dedupe RN-042; con MOBILE_GPS se genera determinísticamente desde `deviceId + t_dispositivo` (RF-102/RN-066) |
| dispositivo_id | FK NOT NULL | RN-039 |
| t_dispositivo / t_recepcion | TIMESTAMPTZ NOT NULL | RF-048, RES-011 — **UTC** |
| lat / lng | DOUBLE PRECISION CHECK (-90..90 / -180..180) | grados decimales |
| precision_m | NUMERIC(5,1) | accuracy del fix (m) — **obligatoria** con MOBILE_GPS (RF-104); base del filtrado RF-105 |
| velocidad_kmh, rumbo | NUMERIC(5,1) / SMALLINT | opcionales; km/h y grados |
| altitud_m | NUMERIC(7,1) | metros (opcional) |
| movimiento | BOOLEAN | motion (opcional) |
| nivel_bateria | SMALLINT CHECK (0..100) | porcentaje — indicador R-013 |
| odometro_reportado_km | NUMERIC(12,1) | opcional RF-049; NULL con MOBILE_GPS (ADR-011) |
| payload_original JSONB | | campos desconocidos conservados (RF-104, R-004) |
| resultado | CHECK IN ('VALIDO','DUPLICADO','INVALIDO','FUERA_SECUENCIA','ATRASADO') | clasificación §25 análisis |
| motivo_rechazo | TEXT | auditoría RF-052 |

**posiciones** — HYPERTABLE; solo mensajes VÁLIDOS (RN-040): `dispositivo_id`, `vehiculo_id`, `lat`, `lng`, `t_dispositivo`, `t_recepcion`, `precision_m`, `velocidad_kmh`, `rumbo`, `altitud_m`, `movimiento`, `nivel_bateria`; PK compuesta `(dispositivo_id, t_dispositivo)` dentro de chunk — **duplica como restricción estructural de idempotencia** (RN-066/RF-102: retransmisiones con la misma clave no insertan).

```sql
-- RN-043: la última posición válida nunca retrocede
-- (enforcement en worker: INSERT solo si t_dispositivo > última conocida del vehículo)
```

**eventos_telemetria** — HYPERTABLE (chunk por `ocurrido_en`): `id`, `dispositivo_id`, `tipo` ('SIN_COMUNICACION','HUECO_TELEMETRIA','DATO_INVALIDO','REINICIO',…), `detalle JSONB`, `ocurrido_en` — RF-060/RF-101; los huecos (≥ 60 s sin posiciones válidas) alimentan KPI-08.

**kilometraje_fuentes** (DA-001/002 — fuente oficial y conciliación)
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | |
| vehiculo_id | BIGINT FK | NOT NULL | |
| fuente | VARCHAR(20) | CHECK IN ('ODOMETRO','GPS_CALCULADO','DISPOSITIVO','MANUAL') | DA-001 |
| valor_km | NUMERIC(12,1) | NOT NULL | kilometraje reportado |
| timestamp_fuente | TIMESTAMPTZ | NOT NULL | momento de la lectura |
| prioridad | SMALLINT | NOT NULL DEFAULT 10 | menor = mayor prioridad (ODOMETRO=1, GPS=2, DISPOSITIVO=3, MANUAL=4) |
| mensaje_telemetria_id | BIGINT FK | NULLABLE | trazabilidad a mensaje origen |
| creado_en | TIMESTAMPTZ | NOT NULL DEFAULT now() | |

```sql
CREATE UNIQUE INDEX ux_km_fuente_vehiculo_ts ON kilometraje_fuentes (vehiculo_id, fuente, timestamp_fuente);
CREATE INDEX ix_km_fuente_vehiculo_prioridad ON kilometraje_fuentes (vehiculo_id, prioridad, timestamp_fuente DESC);
```

**conciliaciones_km** (DA-002 — registro de discrepancias y resolución)
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | |
| vehiculo_id | BIGINT FK | NOT NULL | |
| fecha_conciliacion | TIMESTAMPTZ | NOT NULL DEFAULT now() | |
| km_oficial_anterior | NUMERIC(12,1) | NOT NULL | odometro_actual_km antes |
| km_oficial_nuevo | NUMERIC(12,1) | NOT NULL | odometro_actual_km después |
| fuentes_consideradas JSONB | NOT NULL | snapshot de kilometraje_fuentes usadas |
| regla_aplicada | VARCHAR(50) | NOT NULL | 'MAX_PRIORIDAD', 'PROMEDIO_PONDERADO', 'MANUAL' |
| discrepancia_km | NUMERIC(12,1) | | diferencia vs anterior |
| resuelto_por | BIGINT FK usuarios | NOT NULL | |
| observaciones | TEXT | | |

```sql
CREATE INDEX ix_conciliaciones_vehiculo_fecha ON conciliaciones_km (vehiculo_id, fecha_conciliacion DESC);
```

### 3.5 Mantenimiento y alertas (RF-061…RF-071, RN-045…RN-053)

**planes_mantenimiento**
| Columna | Tipo | Notas |
|---|---|---|
| id | BIGINT PK | |
| vehiculo_id | FK NOT NULL | RN-045 |
| nombre_tarea | VARCHAR(120) | p. ej. “Cambio de aceite” |
| intervalo_km | NUMERIC(10,1) NULL | RN-046 |
| intervalo_dias | INT NULL | RN-046 |
| umbral_alerta_pct | SMALLINT DEFAULT 80 | RN-048 |
| activo | BOOLEAN | |

Regla RN-047 (condición más restrictiva: vence al cumplirse **cualquiera**) se evalúa en worker; el plan guarda `proximo_vencimiento_km/dias` derivados.

**mantenimientos** (historial inmutable — RN-050): `id`, `plan_id` FK, `vehiculo_id`, `realizado_en TIMESTAMPTZ`, `km_al_momento NUMERIC(12,1)`, `tipo`, `observaciones TEXT`, `registrado_por FK usuarios`. Al insertar se recalcula el próximo ciclo (RF-068).

**alertas**
| Columna | Tipo | Notas |
|---|---|---|
| id | BIGINT PK | |
| tipo | CHECK IN ('MANT_PROXIMO','MANT_VENCIDO','SIN_COMUNICACION','TELEMETRIA_INVALIDA') | RF-070 |
| entidad_tipo / entidad_id | VARCHAR/BIGINT | referencia polimórfica |
| estado | CHECK IN ('PENDIENTE','ATENDIDA','DESCARTADA') | RN-051 |
| clave_dedupe | VARCHAR(200) | RN-052: evita duplicados de una misma condición activa |
| generada_en / atendida_en | TIMESTAMPTZ | RN-053 conserva historial |
| atendida_por | FK usuarios | |

```sql
CREATE UNIQUE INDEX ux_alerta_activa ON alertas (clave_dedupe)
WHERE estado = 'PENDIENTE';
```

### 3.6 Auditoría y configuración (RF-072…RF-088, RN transversales)

**auditoria** — APPEND-ONLY (sin UPDATE/DELETE por permisos, RNF-055):
`id`, `usuario_id`, `fecha_hora`, `operacion` ('INSERT','UPDATE','DELETE','ESTADO_CAMBIO','CERRAR_VIAJE','REABRIR_VIAJE',…), `entidad_tipo` ('viaje','vehiculo','ingreso','cierre_financiero','reapertura_autorizada','dispositivo','mensaje_telemetria','posicion','evento_telemetria',…), `entidad_id`, `valores_anteriores JSONB`, `valores_nuevos JSONB`, `ip`, `correlacion_id` (RNF-048).

**configuracion** (RNF-052): `clave VARCHAR UNIQUE`, `valor JSONB`, `descripcion`, `actualizado_por/en` — parámetros: umbral sin comunicación, política retención, regla imputación activa, **parámetros de filtrado de posiciones (RF-105/RN-065: `precision_max_m` — candidato 50, `velocidad_max_kmh` — candidato 160, `salto_max_km`)**, frecuencia nominal de telemetría (`telemetria.intervalo_s` = 30 — DA-004). Cambios auditados (RN-065). Separada por entorno fuera del código (RNF-053).

---

## 4. Clasificación y estrategia de almacenamiento

| Clase (análisis §33) | Tablas | Estrategia |
|---|---|---|
| Maestros | usuarios, roles, vehiculos, conductores, dispositivos, categorias, configuracion | CRUD normal, integridad referencial estricta |
| Transaccionales | viajes, gastos, ingresos, imputaciones, mantenimientos, cierres_financieros, reaperturas_autorizadas | ACID, append donde aplica |
| Alta frecuencia | mensajes_telemetria, posiciones, eventos_telemetria | **Hypertables TimescaleDB** (chunk semanal, compresión nativa, retención `drop_chunks` — DA-007), inserción batch desde worker |
| Alta frecuencia (baja tasa) | kilometraje_fuentes, conciliaciones_km | PostgreSQL regular con índices BTREE |
| Históricos | auditoría + todo lo anterior cerrado | Retención/archivado según DA-007 (partición mensual en `auditoria`) |

Índices clave adicionales: `posiciones USING GIST (geografia)` si se requieren consultas geoespaciales; `viajes (estado, fecha_inicio)`; `gastos (viaje_id)`; reportes agregados vía réplicas de lectura si crecen (ADR-002).

---

## 5. Scripts de migración (convención ADR-007)

Estructura del repositorio:

```
db/migrations/
├── V001__baseline_seguridad.sql        # usuarios, roles, permisos
├── V002__flota_viajes.sql              # vehículos, conductores, viajes + índices parciales
├── V003__finanzas.sql                  # categorías, gastos, fijos, reglas, imputaciones
├── V004__telemetria.sql                # extensión TimescaleDB, dispositivos, hypertables, posiciones
├── V005__mantenimiento_alertas.sql     # planes, mantenimientos, alertas
├── V006__auditoria_config.sql          # auditoría append-only, configuración
└── R__refresh_indicadores.sql          # rutinas idempotentes (opcional)
```

> **Seed V001:** roles iniciales = `ADMIN_FLOTA`, `OPERADOR_DESPACHO`, `MECANICO_TALLER` (opcional). **No** se crea rol `CONDUCTOR`. Si existieran usuarios de prueba con ese rol, limpiar con: `DELETE FROM usuario_rol WHERE rol_id = (SELECT id FROM roles WHERE codigo='CONDUCTOR'); DELETE FROM roles WHERE codigo='CONDUCTOR';` antes de aplicar.

Reglas: numeración monótona `VNNN__descripcion.sql`, cada script con `BEGIN/COMMIT`, sin DDL manual en producción, probadas en CI contra PostgreSQL 15 (verificación RNF-043 de restauración usa dumps generados por pipeline).

Ejemplo canónico (fragmento de V004 — TimescaleDB):

```sql
BEGIN;
CREATE EXTENSION IF NOT EXISTS timescaledb;

CREATE TABLE mensajes_telemetria (
    id                BIGINT GENERATED ALWAYS AS IDENTITY,
    id_mensaje        VARCHAR(64)  NOT NULL,
    dispositivo_id    BIGINT       NOT NULL REFERENCES dispositivos(id),
    t_dispositivo     TIMESTAMPTZ  NOT NULL,
    t_recepcion       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    lat               DOUBLE PRECISION,
    lng               DOUBLE PRECISION,
    precision_m       NUMERIC(5,1),
    nivel_bateria     SMALLINT,
    odometro_reportado_km NUMERIC(12,1),
    payload_original  JSONB,
    resultado         VARCHAR(20)  NOT NULL DEFAULT 'VALIDO',
    motivo_rechazo    TEXT,
    PRIMARY KEY (id, t_recepcion)
);
SELECT create_hypertable('mensajes_telemetria', 't_recepcion',
                         chunk_time_interval => INTERVAL '1 week');

CREATE UNIQUE INDEX ux_msgs_id_mensaje ON mensajes_telemetria (id_mensaje);
COMMIT;
```

> La creación de chunks y la compresión son gestionadas por TimescaleDB (sin
> pg_partman ni jobs propios). La política de retención (`drop_chunks`) se cierra
> con DA-007; el dimensionamiento con DA-005 (referencia: 30 s nominal → ≈ 96 000
> posiciones/día con 100 vehículos).

### 5.1 Scripts de rollback (RNF-043)

Cada migración debe incluir un script de reversión correspondiente. Ejemplo para V003:

```sql
BEGIN;

-- Reversión de imputaciones (si existen)
DROP TABLE IF EXISTS imputaciones CASCADE;

-- Reversión de reglas_imputacion
DROP TABLE IF EXISTS reglas_imputacion CASCADE;

-- Reversión de gastos_fijos
DROP TABLE IF EXISTS gastos_fijos CASCADE;

-- Reversión de gastos
DROP TABLE IF EXISTS gastos CASCADE;

-- Reversión de categorias_gasto
DROP TABLE IF EXISTS categorias_gasto CASCADE;

-- Reversión de ingresos (nueva tabla)
DROP TABLE IF EXISTS ingresos CASCADE;

COMMIT;
```

Ejemplo de rollback para V006 (auditoría):

```sql
BEGIN;

-- Reversión de configuracion
DROP TABLE IF EXISTS configuracion CASCADE;

-- Reversión de auditoria
DROP TABLE IF EXISTS auditoria CASCADE;

COMMIT;
```

**Notas sobre rollback:**
- Los scripts de rollback deben ser idempotentes (usar `IF EXISTS`).
- No ejecutar rollback en producción sin aprobación de DBA.
- Verificar que no existan dependencias antes de eliminar tablas.
- Los datos eliminados no se pueden recuperar sin backup.

---

## 6. Decisiones abiertas que afectan este esquema

| ID | Impacto en el modelo |
|----|----------------------|
| DA-001/002 | ✅ RESUELTO: Implementadas tablas `kilometraje_fuentes` y `conciliaciones_km` para trazabilidad de odómetro/GPS/calculado. En MVP la fuente operativa es `GPS_CALCULADO` (ADR-001 aprobada) |
| DA-003 | Solo define qué valores toma `reglas_imputacion.metodo`; no requiere cambio estructural |
| DA-004 | ✅ RESUELTO: Frecuencia nominal **30 s** (VT-TELE-001); parámetro `telemetria.intervalo_s` en `configuracion` |
| DA-007 | Define política de retención de hypertables (`drop_chunks`) y particiones de `auditoria` (`DROP PARTITION`) |
| DA-008/009 | ✅ RESUELTO: Implementadas tablas `cierres_financieros` y `reaperturas_autorizadas` con auditoría completa |
