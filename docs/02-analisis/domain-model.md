# Modelo de Dominio — SCTF

**Propósito:** definir entidades, agregados, Bounded Contexts, reglas de propiedad y
contratos entre contextos. Este documento es la referencia canónica citada por
`schema.md`, los ADR y `test-strategy.md`.

---

## 1. Ubicación en el conjunto documental

| Artefacto | Referencia |
|---|---|
| Requerimientos de origen | `01-requerimientos/` (RF, RN, UC) |
| Detalle financiero | `02-analisis/analisis-del-sistema.md`, `decisiones-pendientes.md` |
| Realización arquitectónica | `04-arquitectura/architecture-overview.md`, `05-base-datos/schema.md` |

---

## 2. Bounded Contexts

El SCTF se organiza en seis Bounded Contexts. Cada contexto **posee** sus entidades y
se comunica con los demás **solo** mediante contratos definidos (PA-05). Ningún
contexto accede a la base de datos de otro.

| Bounded Context | Entidades que posee | Reglas de negocio |
|---|---|---|
| **Identidad y Acceso** | Usuario, Rol, Permiso, Sesión | RN-001..005 |
| **Operación Logística** | Vehículo, Conductor, Viaje | RN-007..023 |
| **Finanzas** | Ingreso, Gasto, Categoría, GastoFijo, ReglaImputación, Imputación, Indicadores, CierreFinanciero, ReaperturaAutorizada | RN-024..037, RN-054..056, DA-008/009 |
| **Telemetría** | DispositivoTelemetria, MensajeTelemetría, Posición, EventoTelemetría, KilometrajeFuente, ConciliaciónKm | RN-038..044, RN-057..062, RN-064..066, DA-001/002 |
| **Mantenimiento** | PlanMantenimiento, Mantenimiento | RN-045..050 |
| **Auditoría y Configuración** | Alerta, Auditoría, Configuración | RN-051..053, RN-006 |

> **Nota:** `Alerta` es propiedad de Auditoría/Configuración por su naturaleza
> transversal, pero es *consumida* por Operación, Mantenimiento y Telemetría. La
> referencia polimórfica (`entidad_tipo`/`entidad_id`) permite ese cruce.

---

## 3. Entidades y atributos principales

### 3.1 Vehículo (agregado raíz de Operación)
- Identificador, placa (única activa), marca, modelo, tipo, año.
- Odómetro inicial y odómetro actual (Kilometraje Operativo Oficial, ADR-001).
- Estado operativo único.

### 3.2 Viaje (agregado raíz de Operación; agrega finanzas)
- Vehículo, conductor, origen, destino, fechas, flete bruto.
- km inicial y km final.
- Estado del viaje y marca de cierre financiero.

### 3.3 Gasto fijo e Imputación (Finanzas)
- GastoFijo: concepto (seguro/impuesto/depreciación), periodicidad, vigencia.
- ReglaImputación: método + parámetros + versión (ADR-002).
- Imputación: gasto_fijo + regla + versión + viaje + periodo + monto + detalle de
  cálculo (append-only, anti-doble-imputación estructural).

### 3.4 Mensaje/Posición (Telemetría)

> **Estado (ADR-011; validación física VT-TELE-001 pendiente):** fuente MVP =
> smartphone del conductor (`MOBILE_GPS`), app propietaria React Native +
> Traccar Client SDK, frecuencia nominal 30 s (DA-004 resuelta), ingesta directa
> sin Traccar Server (DA-012 resuelta). Timestamps siempre en **UTC**.

- **DispositivoTelemetria** (`TelemetryDevice`): entidad abstracta que representa
  la fuente de telemetría.

  | Atributo | Notas |
  |---|---|
  | `id` | identificador interno |
  | `identifier` | identificador único del dispositivo (serie/IMEI) |
  | `tipo_fuente` | `MOBILE_GPS` (implementado y aprobado en MVP) \| `DEDICATED_GPS` (evolución futura) |
  | `estado` | activo/inactivo; habilitado para transmitir |
  | `vehiculo_id` | FK; único dispositivo activo por vehículo (RN-038/RN-062) |
  | `conductor_id` | FK opcional, cuando aplique (RF-100) |
  | `credencial` | `X-Device-Key` / device token — rotable y revocable (RF-103, RNF-068); independiente de la identidad de usuarios |
  | `last_seen_at` | última comunicación recibida |
  | `created_at` / `updated_at` | auditoría |

  > **Abstracción clave:** el smartphone del conductor es **una instancia** de
  > `DispositivoTelemetria` (`MOBILE_GPS`), **no una entidad "Smartphone"** bajo
  > `Vehículo`. La relación conceptual es `Vehículo 1 — 0..* DispositivoTelemetria
  > 1 — 0..* Posición`, de modo que el dominio no dependa del smartphone y pueda
  > soportar GPS dedicado u otros dispositivos telemáticos sin reconstruir el core
  > (ADR-011, principio arquitectónico: el teléfono solo adquiere y transmite).

- **Posición** (`TelemetryPosition` — solo mensajes válidos):

  | Atributo | Unidad / formato |
  |---|---|
  | `id` | identificador |
  | `device_id` | FK → DispositivoTelemetria |
  | `vehicle_id` | FK → Vehículo (denormalizado para consulta) |
  | `timestamp` | UTC — momento de adquisición (`t_dispositivo`) |
  | `received_at` | UTC — momento de recepción en servidor (`t_recepcion`) |
  | `latitude` / `longitude` | grados decimales |
  | `altitude` | metros |
  | `accuracy` | metros |
  | `speed` | km/h |
  | `heading` | grados |
  | `motion` | booleano |
  | `battery_level` | porcentaje |

  > **Normalización de unidades:** SCTF nunca almacena unidades específicas del
  > proveedor; la conversión ocurre en la ACL de ingesta (PA-01, RF-104).

  > **Idempotencia (RN-066, RF-102):** una posición se identifica unívocamente por
  > `device_id + timestamp`; retransmisiones del buffer offline no generan nuevas
  > filas ni efectos derivados.

- MensajeTelemetría: id único (`id_mensaje`), timestamps (dispositivo/recepción),
  lat/lng, velocidad, odómetro reportado (típicamente ausente con `MOBILE_GPS`),
  payload original, clasificación.

- **Distancia (ADR-001):** dos conceptos independientes por viaje — distancia
  **planificada** (servicio de routing) y distancia **real** (suma de segmentos
  GPS filtrados, RF-098/RN-061) — habilitando KPIs de desviación (RF-106).

### 3.5 Kilometraje y Conciliación (Telemetría/Finanzas)
- KilometrajeFuente: vehículo, fuente (ODOMETRO/GPS_CALCULADO/DISPOSITIVO/MANUAL),
  valor_km, timestamp, prioridad (menor = mayor prioridad), mensaje_telemetria_id.
- ConciliaciónKm: vehículo, fecha, km_oficial_anterior, km_oficial_nuevo,
  fuentes_consideradas (JSONB), regla_aplicada, discrepancia_km, resuelto_por,
  observaciones.

### 3.6 Cierres y Reaperturas Financieras (Finanzas)
- CierreFinanciero: viaje (único), cerrado_por, cerrado_en, km_al_cierre,
  indicadores_snapshot (JSONB), observaciones.
- ReaperturaAutorizada: cierre, autorizado_por, autorizado_en, motivo,
  campos_modificados (JSONB), recalculo_disparado.

---

## 4. Agregados y reglas de consistencia

| Agregado | Invariante clave | Implementación |
|---|---|---|
| Vehículo | un solo estado vigente | `vehiculos.estado` |
| Viaje | un vehículo sin dos viajes activos | índice parcial único `ux_viaje_activo_por_vehiculo` |
| Viaje | un conductor sin dos viajes activos (según config.) | índice parcial `ux_viaje_activo_por_conductor` |
| Vehículo | placa única entre activos | índice parcial `ux_vehiculos_placa_activa` |
| Imputación | no doble imputación | índice único `ux_imputacion_unica` |
| Alerta | una condición activa sin duplicados | índice parcial `ux_alerta_activa` |
| CierreFinanciero | un solo cierre por viaje | constraint UNIQUE en `viaje_id` |
| ReaperturaAutorizada | requiere autorización de rol ADMIN_FLOTA o OPERADOR_DESPACHO | control de acceso en endpoint |
| DispositivoTelemetria | un dispositivo ↔ un vehículo activo; cambio de asociación auditable, incluso con viaje activo | `vehiculo_id` FK UNIQUE WHERE activo (RN-038/RN-062); auditoría RF-107/RN-064 |
| MensajeTelemetría | id único global, sin efectos duplicados | índice único `ux_msgs_id_mensaje` (RN-042) |
| Posición | solo posiciones válidas; única por `device_id + timestamp`; la última no retrocede | PK compuesta + índice único de idempotencia + regla en worker (RN-040/043/044, RN-059, RN-066) |
| KilometrajeFuente | prioridad consistente por fuente | CHECK IN ('ODOMETRO','GPS_CALCULADO','DISPOSITIVO','MANUAL') |
| ConciliaciónKm | registro completo de discrepancias | campos NOT NULL para km_anterior/nuevo |

---

## 5. Flujos de datos entre contextos

- **Telemetría → Operación**: posición actual y kilometraje actualizado (para mapa y
  odómetro del vehículo).
- **Telemetría → Mantenimiento**: kilometraje para evaluar planes.
- **Telemetría → Finanzas**: kilometraje válido para costo/ingreso por km;
  KilometrajeFuente para conciliación (DA-001/002).
- **Operación → Finanzas**: cierre operativo del viaje dispara consolidación
  financiera y entrega km inicial/final.
- **Finanzas → Operación**: no modifica estado; consume viaje como referencia.
- **Finanzas → Auditoría**: cierre/reapertura genera entrada de auditoría con
  snapshot de indicaciones y campos modificados (DA-008/009, RN-054/056).

Contratos de eventos de dominio (si se usan eventos): detallados en
`06-api/contratos-eventos.md`.

---

## 6. Datos compartidos vs. de propiedad exclusiva

| Dato | Contexto propietario | Consumidores |
|---|---|---|
| Vehículo | Operación | Finanzas, Mantenimiento, Telemetría (referencia) |
| Viaje | Operación | Finanzas, Auditoría |
| Kilometraje (oficial) | Telemetría (worker) / corrección auditada | Operación, Mantenimiento, Finanzas |
| KilometrajeFuente | Telemetría (worker) | Finanzas (conciliación), Auditoría |
| GastoFijo/Imputación | Finanzas | Auditoría |
| CierreFinanciero | Finanzas | Auditoría, ReaperturaAutorizada |
| DispositivoTelemetria | Telemetría | Operación, Seguridad |
| Usuario/Rol | Identidad | Todos |

---

## 7. Nota de trazabilidad

Las entidades de este modelo se materializan como tablas en `05-base-datos/schema.md`
y se exponen como recursos en `06-api/openapi.yaml`. Cualquier cambio estructural de
dominio debe reflejarse aquí primero.
