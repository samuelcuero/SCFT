# Diccionario de Datos — SCTF

> **Fase:** 05. Base de Datos
> **Versión:** 2.1 — Actualizado 2026-08-28 (arquitectura MVP aprobada: ADR-011, DA-004/012; ADR-003 revisada → TimescaleDB)
> **Entradas:** `schema.md`, `domain-model.md`, `openapi.yaml`
> **Motor de referencia:** PostgreSQL 15+ + TimescaleDB para datos temporales (ADR-003 revisada, ADR-DB-001 con nota de revisión)

---

## 1. Propósito

Este documento lista todas las entidades del SCTF, sus atributos, tipos, restricciones
y reglas de negocio asociadas. Sirve como referencia canónica para:
- Desarrolladores al implementar migraciones y APIs.
- QA al diseñar tests de integración y validación.
- Stakeholders al revisar el modelo de datos.

> **Nota (actualizada):** Las tablas de alta frecuencia (`mensajes_telemetria`,
> `posiciones`, `eventos_telemetria`) son **hypertables TimescaleDB** (chunking
> semanal por columna temporal, compresión nativa y retención `drop_chunks` —
> ADR-003 revisada). Timestamps siempre en **UTC**.

---

## 2. Convenciones

| Convención | Valor | Referencia |
|---|---|---|
| Naming | `snake_case`, tablas en plural | — |
| PK | `id BIGINT GENERATED ALWAYS AS IDENTITY` | — |
| Trazabilidad | `creado_en`, `actualizado_en`, `creado_por` | RNF-020 |
| Borrado lógico | `activo BOOLEAN DEFAULT TRUE` (excepto append-only) | RES-010 |
| Dinero | `NUMERIC(14,2)` — nunca `FLOAT` | RNF-018 |
| Porcentajes | `NUMERIC(7,4)` | — |
| UUID/Globally unique | `id_mensaje VARCHAR(64) UNIQUE` | D-T03, RN-042 |

---

## 3. Diccionario por Bounded Context

### 3.1 Identidad y Acceso

#### usuarios
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | RN-001 |
| email | VARCHAR(255) | UNIQUE NOT NULL | Identificación de acceso |
| nombre | VARCHAR(120) | NOT NULL | Nombre completo |
| password_hash | VARCHAR(255) | NOT NULL | argon2/bcrypt (RNF-012) |
| activo | BOOLEAN | NOT NULL DEFAULT TRUE | RN-002 |
| token_recuperacion | VARCHAR(255) | NULLABLE | RF-003 |
| token_exp | TIMESTAMPTZ | NULLABLE | RF-003 |
| creado_en | TIMESTAMPTZ | NOT NULL DEFAULT now() | RNF-020 |
| actualizado_en | TIMESTAMPTZ | NULLABLE | RNF-020 |
| creado_por | BIGINT FK usuarios(id) | NULLABLE | RNF-020 |

#### roles
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | |
| nombre | VARCHAR(60) | UNIQUE NOT NULL | ADMIN_FLOTA, OPERADOR_DESPACHO, etc. |
| activo | BOOLEAN | NOT NULL DEFAULT TRUE | |
| creado_en | TIMESTAMPTZ | NOT NULL DEFAULT now() | |

#### permisos
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | |
| codigo | VARCHAR(80) | UNIQUE NOT NULL | ej. `viajes.crear`, `gastos.aprobar` |
| descripcion | TEXT | | |

#### usuario_rol
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| usuario_id | BIGINT FK | PK compuesto | |
| rol_id | BIGINT FK | PK compuesto | |

#### rol_permiso
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| rol_id | BIGINT FK | PK compuesto | |
| permiso_id | BIGINT FK | PK compuesto | |

---

### 3.2 Operación Logística

#### vehiculos
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | RF-009 |
| placa | VARCHAR(20) | UNIQUE parcial `WHERE activo` | RN-007 |
| marca | VARCHAR(80) | NOT NULL | RF-008 |
| modelo | VARCHAR(80) | NOT NULL | RF-008 |
| tipo | VARCHAR(40) | NOT NULL | Catálogo configurable |
| anio | SMALLINT | CHECK (1950–2100) | |
| odometro_inicial_km | NUMERIC(10,1) | NOT NULL DEFAULT 0 | RF-008 |
| odometro_actual_km | NUMERIC(12,1) | NOT NULL | Actualizado solo por worker (RF-050) |
| estado | VARCHAR(20) | CHECK IN ('DISPONIBLE','EN_RUTA','EN_MANTENIMIENTO','FUERA_SERVICIO') | RN-008/009 |
| conductor_id | BIGINT FK conductores(id) | NULLABLE | RF-015/RF-018 |
| activo | BOOLEAN | NOT NULL DEFAULT TRUE | |
| creado_en | TIMESTAMPTZ | NOT NULL DEFAULT now() | |
| actualizado_en | TIMESTAMPTZ | NULLABLE | |
| creado_por | BIGINT FK usuarios(id) | NULLABLE | |

**Índices:**
```sql
CREATE UNIQUE INDEX ux_vehiculos_placa_activa ON vehiculos (placa) WHERE activo;
```

#### conductores
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | |
| nombre | VARCHAR(120) | NOT NULL | |
| identificacion | VARCHAR(30) | UNIQUE NOT NULL | |
| licencia | VARCHAR(30) | NOT NULL | |
| vencimiento_licencia | DATE | NOT NULL | RN-014 |
| telefono | VARCHAR(20) | NULLABLE | |
| activo | BOOLEAN | NOT NULL DEFAULT TRUE | RN-014 |
| creado_en | TIMESTAMPTZ | NOT NULL DEFAULT now() | |
| actualizado_en | TIMESTAMPTZ | NULLABLE | |
| creado_por | BIGINT FK usuarios(id) | NULLABLE | |

#### viajes
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | |
| vehiculo_id | BIGINT FK vehiculos(id) | NOT NULL | RN-017 |
| conductor_id | BIGINT FK conductores(id) | NOT NULL | RN-018 |
| origen | VARCHAR(200) | NOT NULL | RF-020 |
| destino | VARCHAR(200) | NOT NULL | RF-020 |
| fecha_inicio | TIMESTAMPTZ | NOT NULL | RF-020 |
| fecha_fin_prevista | TIMESTAMPTZ | | RF-020 |
| fecha_fin_real | TIMESTAMPTZ | | RF-020 |
| estado | VARCHAR(20) | CHECK IN ('PROGRAMADO','EN_CURSO','FINALIZADO','CANCELADO') | RF-021 |
| km_inicial | NUMERIC(12,1) | NOT NULL | cierre operativo §27 análisis |
| km_final | NUMERIC(12,1) | CHECK (km_final >= km_inicial) | cierre operativo §27 análisis |
| flete_bruto | NUMERIC(14,2) | NOT NULL DEFAULT 0 | RF-025/RN-024 |
| cierre_financiero | TIMESTAMPTZ | NULLABLE | DA-008 (RN-054) |
| activo | BOOLEAN | NOT NULL DEFAULT TRUE | |
| creado_en | TIMESTAMPTZ | NOT NULL DEFAULT now() | |
| actualizado_en | TIMESTAMPTZ | NULLABLE | |
| creado_por | BIGINT FK usuarios(id) | NULLABLE | |

**Índices:**
```sql
CREATE UNIQUE INDEX ux_viaje_activo_por_vehiculo ON viajes (vehiculo_id)
  WHERE estado IN ('PROGRAMADO','EN_CURSO');

CREATE UNIQUE INDEX ux_viaje_activo_por_conductor ON viajes (conductor_id)
  WHERE estado IN ('PROGRAMADO','EN_CURSO');
```

---

### 3.3 Finanzas

#### categorias_gasto
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | |
| nombre | VARCHAR(80) | UNIQUE NOT NULL | |
| tipo | VARCHAR(10) | CHECK IN ('VARIABLE','FIJO') | |
| activo | BOOLEAN | NOT NULL DEFAULT TRUE | |
| creado_en | TIMESTAMPTZ | NOT NULL DEFAULT now() | |

#### gastos
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | |
| viaje_id | BIGINT FK viajes(id) | NOT NULL | RN-025 |
| categoria_id | BIGINT FK categorias_gasto(id) | NOT NULL | RF-029 |
| valor | NUMERIC(14,2) | CHECK (valor >= 0) | RN-029; reversos como registros de ajuste |
| fecha_gasto | DATE | NOT NULL | RF-030 |
| descripcion | TEXT | | |
| evidencia_url | TEXT | | RF-031 |
| evidencia_ref | TEXT | | RF-031 |
| estado | VARCHAR(10) | CHECK IN ('REGISTRADO','ANULADO') | RF-033 |
| activo | BOOLEAN | NOT NULL DEFAULT TRUE | |
| creado_en | TIMESTAMPTZ | NOT NULL DEFAULT now() | |
| actualizado_en | TIMESTAMPTZ | NULLABLE | |
| creado_por | BIGINT FK usuarios(id) | NULLABLE | |

#### gastos_fijos
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | |
| vehiculo_id | BIGINT FK vehiculos(id) | NULLABLE | NULL = flota general |
| categoria_id | BIGINT FK categorias_gasto(id) | NOT NULL | |
| concepto | VARCHAR(40) | NOT NULL | 'SEGURO','IMPUESTO','DEPRECIACION',… |
| valor_periodo | NUMERIC(14,2) | CHECK (valor_periodo >= 0) | |
| periodicidad | VARCHAR(10) | CHECK IN ('MENSUAL','TRIMESTRAL','ANUAL','UNICO') | |
| vigente_desde | DATE | NOT NULL | |
| vigente_hasta | DATE | NULLABLE | RN-031 |
| activo | BOOLEAN | NOT NULL DEFAULT TRUE | |
| creado_en | TIMESTAMPTZ | NOT NULL DEFAULT now() | |
| actualizado_en | TIMESTAMPTZ | NULLABLE | |
| creado_por | BIGINT FK usuarios(id) | NULLABLE | |

#### reglas_imputacion
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | |
| nombre | VARCHAR(120) | NOT NULL | |
| metodo | VARCHAR(15) | CHECK IN ('KM','TIEMPO','N_VIAJES','UTILIZACION','PORCENTAJE') | RN-030/032 |
| parametros | JSONB | NOT NULL | Parámetros del método |
| version | INT | NOT NULL DEFAULT 1 | ADR-002 |
| activa | BOOLEAN | NOT NULL DEFAULT TRUE | |
| creado_en | TIMESTAMPTZ | NOT NULL DEFAULT now() | |

#### imputaciones
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | |
| gasto_fijo_id | BIGINT FK gastos_fijos(id) | NOT NULL | Origen |
| regla_id | BIGINT FK reglas_imputacion(id) | NOT NULL | |
| regla_version | INT | NOT NULL | Trazabilidad ADR-002 |
| viaje_id | BIGINT FK viajes(id) | NOT NULL | Destino |
| periodo | DATE | NOT NULL | Mes de imputación |
| monto_imputado | NUMERIC(14,2) | CHECK (monto_imputado > 0) | |
| calculo_detalle | JSONB | | Reconstrucción RNF-018 |
| creado_en | TIMESTAMPTZ | NOT NULL DEFAULT now() | |

**Índices:**
```sql
CREATE UNIQUE INDEX ux_imputacion_unica
  ON imputaciones (gasto_fijo_id, viaje_id, periodo, regla_id);
```

#### indicadores_viaje
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| viaje_id | BIGINT FK viajes(id) | PK | |
| costo_total | NUMERIC(14,2) | NOT NULL | RF-039 |
| margen_neto | NUMERIC(14,2) | NOT NULL | RF-040 |
| margen_pct | NUMERIC(7,4) | NOT NULL | RF-041 |
| km_recorridos | NUMERIC(12,1) | NOT NULL | RF-042 |
| costo_km | NUMERIC(14,2) | | RF-043 |
| ingreso_km | NUMERIC(14,2) | | RF-044 |
| calculado_en | TIMESTAMPTZ | NOT NULL | |
| datos_incompletos | BOOLEAN | NOT NULL DEFAULT FALSE | RF-037 (criterio de consistencia) |

#### cierres_financieros
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | |
| viaje_id | BIGINT FK viajes(id) | NOT NULL | |
| usuario_id | BIGINT FK usuarios(id) | NOT NULL | |
| accion | VARCHAR(15) | CHECK IN ('CERRAR','REABRIR','MODIFICAR') | ADR-010 |
| timestamp | TIMESTAMPTZ | NOT NULL DEFAULT now() | |
| justificacion | TEXT | NOT NULL | |
| valores_anteriores | JSONB | NULLABLE | |
| valores_nuevos | JSONB | NULLABLE | |

---

### 3.4 Telemetría

#### dispositivos
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | |
| tipo_fuente | VARCHAR(20) | NOT NULL DEFAULT 'MOBILE_GPS', CHECK IN ('MOBILE_GPS','DEDICATED_GPS') | Fuente de telemetría (ADR-011 **aprobada**): MVP = MOBILE_GPS (smartphone del conductor, React Native + Traccar Client SDK); DEDICATED_GPS futuro |
| fabricante | VARCHAR(80) | NOT NULL | con MOBILE_GPS: 'SCTF' |
| modelo | VARCHAR(80) | | con MOBILE_GPS: 'SCTF Mobile Tracking App' |
| serie | VARCHAR(80) | UNIQUE NOT NULL | SUP-002 |
| credencial_hash | VARCHAR(255) | NOT NULL | Autenticación ingesta (`X-Device-Key` / device token — RF-103); rotable y revocable (RNF-068) |
| vehiculo_id | BIGINT FK vehiculos(id) | UNIQUE WHERE activo | RN-038/RN-062 (un dispositivo ↔ un vehículo) |
| conductor_id | BIGINT FK conductores(id) | NULLABLE | RF-100 — asociación opcional cuando aplique |
| activo | BOOLEAN | NOT NULL DEFAULT TRUE | RF-088 |
| last_seen_at | TIMESTAMPTZ | | Detector RF-057 y RF-101 |
| creado_en | TIMESTAMPTZ | NOT NULL DEFAULT now() | |

> Alta/cambio/baja de asociación se registra en `auditoria` (RF-107); la reasignación con viaje activo exige confirmación (RN-064).

#### mensajes_telemetria (HYPERTABLE — chunk semanal por t_recepcion)
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK técnico | |
| id_mensaje | VARCHAR(64) | UNIQUE GLOBAL NOT NULL | D-T03, RN-042; con MOBILE_GPS derivado determinísticamente de `deviceId + t_dispositivo` (RF-102/RN-066) |
| dispositivo_id | BIGINT FK dispositivos(id) | NOT NULL | RN-039 |
| t_dispositivo | TIMESTAMPTZ | NOT NULL | RF-048 — UTC (adquisición) |
| t_recepcion | TIMESTAMPTZ | NOT NULL DEFAULT now() | RES-011 — UTC (recepción) |
| lat | DOUBLE PRECISION | CHECK (-90..90) | grados decimales |
| lng | DOUBLE PRECISION | CHECK (-180..180) | grados decimales |
| precision_m | NUMERIC(5,1) | NOT NULL (con MOBILE_GPS) | accuracy del fix en metros — RF-104; base del filtrado RF-105 |
| velocidad_kmh | NUMERIC(5,1) | | km/h |
| rumbo | SMALLINT | CHECK (0..360) | grados |
| altitud_m | NUMERIC(7,1) | | metros |
| movimiento | BOOLEAN | | motion |
| nivel_bateria | SMALLINT | CHECK (0..100) | porcentaje — indicador R-013 |
| odometro_reportado_km | NUMERIC(12,1) | | RF-049; NULL con MOBILE_GPS (ADR-011) |
| payload_original | JSONB | | Campos desconocidos conservados (RF-104, R-004) |
| resultado | VARCHAR(20) | CHECK IN ('VALIDO','DUPLICADO','INVALIDO','FUERA_SECUENCIA','ATRASADO') | Clasificación §25 análisis |
| motivo_rechazo | TEXT | | Auditoría RF-052 |

**Hypertable:**
```sql
SELECT create_hypertable('mensajes_telemetria', 't_recepcion',
                         chunk_time_interval => INTERVAL '1 week');
```

**Índices:**
```sql
CREATE UNIQUE INDEX ux_msgs_id_mensaje ON mensajes_telemetria (id_mensaje);
```

#### posiciones (HYPERTABLE; solo mensajes VÁLIDOS)
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| dispositivo_id | BIGINT FK dispositivos(id) | NOT NULL | PK compuesta — parte 1 |
| vehiculo_id | BIGINT FK vehiculos(id) | NOT NULL | RN-040 (denormalizado para consulta) |
| lat | DOUBLE PRECISION | NOT NULL | grados decimales |
| lng | DOUBLE PRECISION | NOT NULL | grados decimales |
| t_dispositivo | TIMESTAMPTZ | NOT NULL | PK compuesta — parte 2; UTC (adquisición) |
| t_recepcion | TIMESTAMPTZ | NOT NULL | UTC (recepción) |
| precision_m | NUMERIC(5,1) | | metros |
| velocidad_kmh | NUMERIC(5,1) | | km/h |
| rumbo | SMALLINT | | grados |
| altitud_m | NUMERIC(7,1) | | metros |
| movimiento | BOOLEAN | | motion |
| nivel_bateria | SMALLINT | | porcentaje |

**PK:** `(dispositivo_id, t_dispositivo)` dentro de chunk — **restricción estructural de idempotencia** (RN-066/RF-102: las retransmisiones con la misma clave no insertan).
**Hypertable:** chunking semanal por `t_dispositivo`; compresión nativa para chunks históricos.

#### eventos_telemetria
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | |
| dispositivo_id | BIGINT FK dispositivos(id) | NOT NULL | |
| tipo | VARCHAR(30) | NOT NULL | 'SIN_COMUNICACION','HUECO_TELEMETRIA','DATO_INVALIDO','REINICIO',… |
| detalle | JSONB | | RF-060; los huecos (≥ 60 s) alimentan KPI-08 |
| ocurrido_en | TIMESTAMPTZ | NOT NULL | UTC |
| creado_en | TIMESTAMPTZ | NOT NULL DEFAULT now() | |

---

### 3.5 Mantenimiento

#### planes_mantenimiento
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | |
| vehiculo_id | BIGINT FK vehiculos(id) | NOT NULL | RN-045 |
| nombre_tarea | VARCHAR(120) | NOT NULL | ej. "Cambio de aceite" |
| intervalo_km | NUMERIC(10,1) | NULL | RN-046 |
| intervalo_dias | INT | NULL | RN-046 |
| umbral_alerta_pct | SMALLINT | DEFAULT 80 | RN-048 |
| activo | BOOLEAN | NOT NULL DEFAULT TRUE | |
| creado_en | TIMESTAMPTZ | NOT NULL DEFAULT now() | |
| actualizado_en | TIMESTAMPTZ | NULLABLE | |

> **RN-047:** Condición más restrictiva (vence al cumplirse **cualquiera**).
> `proximo_vencimiento_km/dias` se derivan en worker.

#### mantenimientos
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | |
| plan_id | BIGINT FK planes_mantenimiento(id) | NOT NULL | |
| vehiculo_id | BIGINT FK vehiculos(id) | NOT NULL | |
| realizado_en | TIMESTAMPTZ | NOT NULL | |
| km_al_momento | NUMERIC(12,1) | NOT NULL | |
| tipo | VARCHAR(40) | NOT NULL | |
| observaciones | TEXT | | |
| registrado_por | BIGINT FK usuarios(id) | NOT NULL | |
| creado_en | TIMESTAMPTZ | NOT NULL DEFAULT now() | |

> **RN-050:** Historial inmutable (sin UPDATE/DELETE).
> Al insertar se recalcula el próximo ciclo (RF-068).

---

### 3.6 Auditoría y Configuración

#### alertas
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | |
| tipo | VARCHAR(20) | CHECK IN ('MANT_PROXIMO','MANT_VENCIDO','SIN_COMUNICACION','TELEMETRIA_INVALIDA') | RF-070 |
| entidad_tipo | VARCHAR(40) | | Referencia polimórfica |
| entidad_id | BIGINT | | Referencia polimórfica |
| estado | VARCHAR(10) | CHECK IN ('PENDIENTE','ATENDIDA','DESCARTADA') | RN-051 |
| clave_dedupe | VARCHAR(200) | NOT NULL | RN-052: evita duplicados |
| generada_en | TIMESTAMPTZ | NOT NULL DEFAULT now() | |
| atendida_en | TIMESTAMPTZ | NULLABLE | RN-053 |
| atendida_por | BIGINT FK usuarios(id) | NULLABLE | |
| creado_en | TIMESTAMPTZ | NOT NULL DEFAULT now() | |

**Índices:**
```sql
CREATE UNIQUE INDEX ux_alerta_activa ON alertas (clave_dedupe)
  WHERE estado = 'PENDIENTE';
```

#### auditoria (APPEND-ONLY)
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT IDENTITY | PK | |
| usuario_id | BIGINT FK usuarios(id) | NULLABLE | |
| fecha_hora | TIMESTAMPTZ | NOT NULL DEFAULT now() | |
| operacion | VARCHAR(20) | NOT NULL | 'INSERT','UPDATE','DELETE','ESTADO_CAMBIO',… |
| entidad_tipo | VARCHAR(40) | NOT NULL | |
| entidad_id | BIGINT | NOT NULL | |
| valores_anteriores | JSONB | | |
| valores_nuevos | JSONB | | |
| ip | VARCHAR(45) | | |
| correlacion_id | UUID | | RNF-048 |

> **RNF-055:** Sin UPDATE/DELETE por permisos.

#### configuracion
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| clave | VARCHAR(100) | PK | |
| valor | JSONB | NOT NULL | |
| descripcion | TEXT | | |
| actualizado_por | BIGINT FK usuarios(id) | | |
| actualizado_en | TIMESTAMPTZ | | |

> **RNF-052/053:** Separada por entorno fuera del código.

---

## 4. Clasificación de Tablas

| Clase (análisis §33) | Tablas | Estrategia |
|---|---|---|
| **Maestros** | usuarios, roles, permisos, vehiculos, conductores, dispositivos, categorias_gasto, configuracion | CRUD normal, integridad referencial estricta |
| **Transaccionales** | viajes, gastos, ingresos, imputaciones, mantenimientos, cierres_financieros | ACID, append donde aplica |
| **Alta frecuencia** | mensajes_telemetria, posiciones, eventos_telemetria | Hypertables TimescaleDB (chunking semanal, compresión, retención — ADR-003 revisada), inserción batch desde worker |
| **Históricos** | auditoría + todo lo anterior cerrado | Retención/archivado según DA-007 |

---

## 5. Índices Clave Adicionales

| Índice | Tabla | Propósito |
|---|---|---|
| `ux_vehiculos_placa_activa` | vehiculos | RN-007: placa única entre activos |
| `ux_viaje_activo_por_vehiculo` | viajes | RN-023: un viaje activo por vehículo |
| `ux_viaje_activo_por_conductor` | viajes | RN-015: conductor sin múltiples viajes activos |
| `ux_imputacion_unica` | imputaciones | RN-033: no doble imputación |
| `ux_alerta_activa` | alertas | RN-052: una condición activa sin duplicados |
| `ux_msgs_id_mensaje` | mensajes_telemetria | D-T03: deduplicación global (con MOBILE_GPS: derivado de `deviceId + t_dispositivo` — RN-066) |
| `posiciones USING GIST (geografia)` | posiciones | Consultas geoespaciales (si se requieren) |
| `viajes (estado, fecha_inicio)` | viajes | Consultas de reporting |
| `gastos (viaje_id)` | gastos | Consultas por viaje |
| PK compuesta `(dispositivo_id, t_dispositivo)` | posiciones | Idempotencia estructural (RN-066/RF-102) + rango temporal en chunks |