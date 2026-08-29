# Máquinas de Estado — SCTF

**Fuente única de verdad (SSOT)** para los estados de Vehículo, Viaje, Alerta y
clasificación de mensajes de telemetría. Definiciones canónicas en
`glossary.md` §3–§5. Los códigos se usan en esquema BD (`vehiculos.estado`,
`viajes.estado`, `alertas.estado`, `mensajes_telemetria.resultado`), API
(`EstadoVehiculo`, `EstadoViaje`, `EstadoAlerta`) y UI (badges, filtros).

---

## 1. Estado Operativo del Vehículo

```mermaid
stateDiagram-v2
    [*] --> DISPONIBLE : Registro / Alta
    DISPONIBLE --> EN_RUTA : Inicio de viaje (UC-005)
    EN_RUTA --> DISPONIBLE : Finalización normal (UC-006)
    EN_RUTA --> EN_MANTENIMIENTO : Mantenimiento programado/vencido
    EN_RUTA --> FUERA_SERVICIO : Baja / Incidente grave
    DISPONIBLE --> EN_MANTENIMIENTO : Mantenimiento programado
    EN_MANTENIMIENTO --> DISPONIBLE : Mantenimiento registrado (UC-012)
    FUERA_SERVICIO --> DISPONIBLE : Reparación/Rehabilitación
    FUERA_SERVICIO --> [*] : Baja definitiva
```

| Estado | Código | Significado | Transiciones válidas |
|---|---|---|---|
| Disponible | `DISPONIBLE` | Listo para asignación a viaje | → `EN_RUTA`, `EN_MANTENIMIENTO`, `FUERA_SERVICIO` |
| En Ruta | `EN_RUTA` | Tiene un viaje activo (`EN_CURSO`) | → `DISPONIBLE`, `EN_MANTENIMIENTO`, `FUERA_SERVICIO` |
| En Mantenimiento | `EN_MANTENIMIENTO` | En proceso de mantenimiento | → `DISPONIBLE` |
| Fuera de Servicio | `FUERA_SERVICIO` | Inhabilitado operativamente | → `DISPONIBLE`, `[*]` |

**Reglas (glossary §3, RN-008..013):**
- Un vehículo tiene **exactamente un** estado vigente.
- `EN_MANTENIMIENTO` y `FUERA_SERVICIO` no son asignables a viajes (RN-010/011).
- `EN_RUTA` impide segundo viaje activo (RN-012/023).
- Todo cambio se audita: usuario, timestamp, motivo (RF-013).

---

## 2. Estado del Viaje

```mermaid
stateDiagram-v2
    [*] --> PROGRAMADO : Crear viaje (UC-004)
    PROGRAMADO --> EN_CURSO : Iniciar viaje (UC-005)
    PROGRAMADO --> CANCELADO : Cancelar antes de iniciar
    EN_CURSO --> FINALIZADO : Finalizar viaje (UC-006)
    EN_CURSO --> CANCELADO : Cancelar en curso (excepcional)
    FINALIZADO --> [*] : Cierre financiero (DA-008)
    CANCELADO --> [*] : No genera costos futuros (RN-022)
```

| Estado | Código | Significado | Transiciones válidas |
|---|---|---|---|
| Programado | `PROGRAMADO` | Recursos asignados, sin iniciar | → `EN_CURSO`, `CANCELADO` |
| En Curso | `EN_CURSO` | Operación en marcha | → `FINALIZADO`, `CANCELADO` |
| Finalizado | `FINALIZADO` | Operación cerrada, habilita consolidación | → (cierre financiero) |
| Cancelado | `CANCELADO` | Anulado, sin costos futuros | → (terminal) |

**Reglas (glossary §4, RN-019..023):**
- `PROGRAMADO` requiere vehículo `DISPONIBLE` y conductor habilitado (RN-019).
- Inicio: viaje → `EN_CURSO` **y** vehículo → `EN_RUTA` atómicamente (RN-020).
- Finalización exige condiciones mínimas de cierre operativo (RN-021).
- `CANCELADO` no cuenta como finalizado ni genera costos (RN-022).
- Un vehículo no admite dos viajes activos (índice parcial único, RN-023).

> ⚠️ **Termino prohibido:** `DESPACHADO` — aparece en UX v1.2 (UF-001) y
> **no existe** en requerimientos, esquema ni API. Se normaliza a `PROGRAMADO`.
> Ver decisión D-T02 (`glossary.md`).

---

## 3. Estado de Alerta

```mermaid
stateDiagram-v2
    [*] --> PENDIENTE : Generación automática o manual
    PENDIENTE --> ATENDIDA : Usuario autorizado atiende
    PENDIENTE --> DESCARTADA : Usuario autorizado descarta
    ATENDIDA --> [*] : Historial conservado (RN-053)
    DESCARTADA --> [*] : Historial conservado (RN-053)
```

| Estado | Código | Significado |
|---|---|---|
| Pendiente | `PENDIENTE` | Requiere atención |
| Atendida | `ATENDIDA` | Gestionada, conserva historial |
| Descartada | `DESCARTADA` | No requiere acción, conserva historial |

**Reglas (RN-051..053):**
- Dedupe por `clave_dedupe`: una condición activa no genera alertas duplicadas (RN-052).
- Índice parcial único `ux_alerta_activa` garantiza la regla en BD.
- Atención/descarte registra `atendida_por` y `atendida_en`.

---

## 4. Clasificación de Mensajes de Telemetría

```mermaid
stateDiagram-v2
    [*] --> RECIBIDO : Ingesta HTTP 202
    RECIBIDO --> VALIDO : Valida esquema + negocio
    RECIBIDO --> DUPLICADO : id_mensaje ya procesado
    RECIBIDO --> INVALIDO : Coords/rango/odómetro inválidos
    RECIBIDO --> FUERA_SECUENCIA : t_dispositivo < último conocido
    RECIBIDO --> ATRASADO : Fuera de ventana de tolerancia
    VALIDO --> PROCESADO : Actualiza posición/km/eventos
    DUPLICADO --> IGNORADO : Sin efectos secundarios (RN-042)
    INVALIDO --> AUDITADO : Conserva payload + motivo (RN-041)
    FUERA_SECUENCIA --> REEVALUADO : Si dentro de ventana, actualiza si más reciente (RN-043)
    ATRASADO --> ALMACENADO : Según política temporal (RES-011)
```

| Clasificación | Código | Efecto en operación |
|---|---|---|
| Válido | `VALIDO` | Actualiza posición, kilometraje, eventos (RN-040) |
| Duplicado | `DUPLICADO` | Cero efectos; idempotencia por `id_mensaje` único global (D-T03) |
| Inválido | `INVALIDO` | Nunca actualiza operación; conserva payload + motivo (RF-052, RN-041) |
| Fuera de secuencia | `FUERA_SECUENCIA` | No sobrescribe info más reciente (RN-043) |
| Atrasado | `ATRASADO` | Se almacena según política (RES-011, DA-004/006) |

**Reglas clave (glossary §5):**
- Deduplicación canónica por `id_mensaje` único global (openapi.yaml + schema.md).
- Con la fuente MVP `MOBILE_GPS` (ADR-011 aprobada), `id_mensaje` se deriva determinísticamente de `deviceId + t_dispositivo` (RF-102/RN-066): las retransmisiones del buffer offline son idempotentes.
- Modelo alternativo con clave compuesta + ventana (telemetria-view §8.2) **no prevalece** (D-T03).
- Odómetro monotónico: `odometro_actual_km` nunca decrece (worker-only write).

---

## 4-bis. Estado de Comunicación del Dispositivo (ADR-011 aprobada)

> Máquina de estado **derivada** (no almacenada como columna): se calcula a partir
> de `dispositivos.last_seen_at` y la frecuencia nominal de **30 s** (DA-004).
> Umbrales configurables vía `configuracion` (RF-105-style, valores candidatos).
> Estados visibles en mapa de flota, ficha de vehículo y dashboard.
> **Nota:** registro de códigos canónicos como decisión `D-Txx` en `glossary.md`
> pendiente de la pasada de índices (Fase 10 del plan 2.2).

```mermaid
stateDiagram-v2
    [*] --> ONLINE : Asociación dispositivo-vehículo (UC-018)
    ONLINE --> SILENCIO_RECIENTE : last_seen > 60 s (2× intervalo nominal)
    SILENCIO_RECIENTE --> ONLINE : Posición válida recibida
    SILENCIO_RECIENTE --> OFFLINE : last_seen > umbral RF-057 (candidato 5 min)
    OFFLINE --> ONLINE : Posición válida recibida → alerta SIN_COMUNICACION resuelta
    OFFLINE --> [*] : Dispositivo desactivado (RF-088)
```

| Estado | Código | Criterio (frecuencia nominal 30 s) | UI / alerta |
|---|---|---|---|
| En línea | `ONLINE` | `last_seen_at` ≤ 60 s (≤ 2× intervalo) | Punto verde en mapa; sin alerta |
| Silencio reciente | `SILENCIO_RECIENTE` | > 60 s y ≤ umbral RF-057 (candidato 5 min) | Punto ámbar; sin alerta formal; visible en dashboard |
| Sin comunicación | `OFFLINE` | > umbral RF-057 | Punto gris + alerta `SIN_COMUNICACION` (RN-051); evento `HUECO_TELEMETRIA` (RF-101, KPI-08) |

**Reglas (RF-057, RF-101, RN-052):**
- La transición a `OFFLINE` dispara alerta con `clave_dedupe` (sin duplicados — RN-052).
- `SILENCIO_RECIENTE` es **informativo**: permite actuar antes de la alerta formal.
- El dashboard distingue siempre **última comunicación** (`last_seen_at`) de **última posición válida** (RN-044): un dispositivo puede comunicar sin producir posiciones válidas (p. ej. GPS desactivado — R-014).

---

## 5. Matriz de uso en capas

| Estado | BD (CHECK) | API (enum) | UI (badge/tokens) | UX (referencia) |
|---|---|---|---|---|
| Vehículo | `vehiculos.estado` | `EstadoVehiculo` | `status-success/warning/danger/offline` | glossary §3 |
| Viaje | `viajes.estado` | `EstadoViaje` | `status-success/warning/danger` | glossary §4 |
| Alerta | `alertas.estado` | `EstadoAlerta` | `status-warning/danger` | glossary §6 |
| Telemetría | `mensajes_telemetria.resultado` | — (interno) | — | glossary §5 |
| Comunicación dispositivo | derivado de `dispositivos.last_seen_at` | `EstadoComunicacionDispositivo` (§4-bis) | `status-success/warning/offline` | §4-bis (ADR-011 aprobada) |

---

## 6. Historial de decisiones

| ID | Decisión | Fecha | Commit |
|---|---|---|---|
| D-T02 | `DESPACHADO` → `PROGRAMADO` | Fase 4 | — |
| D-T03 | `id_mensaje` global único prevalece | Fase 5 | — |
| D-T01 | Roles canónicos = perfiles RN-004 | Fase 0 | `4a4bcfe` |