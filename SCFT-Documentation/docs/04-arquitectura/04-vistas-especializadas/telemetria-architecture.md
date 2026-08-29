# Arquitectura del Subsistema de Telemetría

**Producto:** Sistema de Control y Telemetría de Flotas (SCTF)  
**Versión:** 1.0  
**Estado:** Finalizado (v2.0)  
**Fecha:** Agosto 2026  
**Nivel:** Vista especializada de arquitectura

---

## 1. Propósito

La telemetría es el subsistema de mayor volumen y velocidad de datos dentro del SCTF. Los dispositivos de telemetría transmiten tramas de posición, velocidad, rumbo y eventos de forma continua, generando flujos de datos con las siguientes características:

- **Alta frecuencia:** Múltiples mensajes por vehículo por minuto.
- **Datos imperfectos:** Mensajes duplicados, retrasados, incompletos, fuera de secuencia o con pérdida temporal de conectividad.
- **Heterogeneidad de protocolos:** Diferentes fabricantes GPS utilizan formatos y protocolos propietarios.
- **Impacto transversal:** La telemetría alimenta el kilometraje operativo, las alertas de mantenimiento, la visualización en mapa y los cálculos financieros dependientes de kilómetros recorridos.

Esta vista especializada documenta la arquitectura interna del subsistema de telemetría, complementando el C4 Level 2 (Containers) sin duplicar su contenido.

> **Fuente de telemetría del MVP (ADR-011 — arquitectura aprobada tras VT-TELE-001):**
> el dispositivo es el **smartphone del conductor** (`tipo_fuente = MOBILE_GPS`),
> con la app propietaria **React Native + Traccar Client SDK**, transmisión
> automática en segundo plano a frecuencia nominal de **30 segundos**. Ver §2.1.
> La arquitectura de ingesta, procesamiento y persistencia permanece independiente
> del tipo de dispositivo.

---

## 2. Alcance

Este documento cubre:

- Flujo general de telemetría desde el dispositivo GPS hasta la persistencia.
- Telemetry Ingress y adaptadores de protocolo.
- Anti-Corruption Layer (ACL) para desacoplamiento del fabricante.
- Normalización a modelo interno común.
- Deduplicación e idempotencia.
- Procesamiento: actualización de posición, eventos y kilometraje.
- Persistencia diferenciada por tipo de dato.
- Tolerancia a fallos y escenarios de error.
- Flujos críticos con diagramas Mermaid.

**No cubre:**

- Detalle de componentes internos de dominios de negocio (Operación, Finanzas, Mantenimiento).
- Esquemas de base de datos específicos.
- Detalle de la tecnología de almacenamiento: definida en **ADR-003 (revisada,
  2026-08-28): PostgreSQL + TimescaleDB hypertables**.

---

## 2.1 Fuente de telemetría móvil (ADR-011 — aprobada)

### 2.1.1 Decisión y niveles de certeza

| Nivel | Contenido |
|---|---|
| **Decidido y validado** | El MVP usa el GPS/GNSS del smartphone del conductor como fuente primaria de telemetría (restricción de presupuesto: sin hardware GPS dedicado). **Validado en prueba de campo VT-TELE-001** (30 s, segundo plano, pantalla apagada). |
| **Decidido** | Cliente móvil de producción: **app propietaria mínima React Native + TypeScript integrando Traccar Client SDK** (DA-012 resuelta). El SDK gestiona segundo plano, persistencia local y retransmisión. |
| **Decidido** | Frecuencia nominal de transmisión: **30 segundos** (DA-004 resuelta). 20 s queda como parámetro configurable futuro. |
| **Descartado** | Traccar Server como intermediario; app externa de rastreo como producto; GPS dedicado en el MVP (evolución futura vía `DEDICATED_GPS`). |

> El SCTF **no depende de Traccar Server**: el SDK del cliente corre dentro de la
> app propia y transmite directamente al contrato canónico propio (ADR-005).
> El dominio queda aislado mediante la abstracción `DispositivoTelemetria`
> (`tipo_fuente = MOBILE_GPS | DEDICATED_GPS`).

### 2.1.2 Cadena de adquisición

```text
Conductor
    ↓ conduce (sin intervenir en la telemetría)
Smartphone — SCTF Mobile Tracking App (React Native)
    ↓
Traccar Client SDK (segundo plano, buffer local, reintentos)
    ↓
GPS/GNSS — posición cada 30 s
    ↓ HTTPS (POST /api/v1/telemetry/positions, X-Device-Key — ADR-005)
Telemetry Ingress → Cola Redis/BullMQ → Workers → PostgreSQL + TimescaleDB (ADR-003)
```

### 2.1.3 Implicaciones específicas del origen móvil

- **Operación en segundo plano** (RNF-063): **validada** en VT-TELE-001 con
  pantalla apagada; el SDK gestiona el servicio en primer plano con notificación
  persistente (mitiga R-015).
- **Batería y conectividad** (R-013/R-016): frecuencia nominal 30 s resuelta
  (RNF-066, DA-004) tras verificar equilibrio entre resolución, batería y datos.
- **Buffer local e idempotencia** (RNF-064, RF-102/RN-066): ante pérdida de
  conectividad, el SDK acumula posiciones y las retransmite al reconectar; la
  ingesta deduplica por clave semántica `deviceId + timestamp` (§8.2) y procesa
  los lotes en orden temporal de adquisición (§8.3).
- **Odómetro ausente:** con `MOBILE_GPS` el dispositivo no reporta odómetro; el
  kilometraje entre anclas físicas se calcula por sumatoria de segmentos GPS
  filtrados (§9.3 y ADR-001, aprobada).
- **Distancia planificada vs. real** (RF-106): se registran como conceptos
  independientes (ADR-001); habilita KPIs de desviación.
- **Huecos de telemetría:** se registran como eventos (RF-101, KPI-08) y
  alimentan la detección de silencio (§9.2); umbral de gap = 2× 30 s = 60 s.
- **Precisión variable** (R-017): las reglas de filtrado con umbrales
  configurables (RN-059/060, RF-105/RN-065) y la validación de saltos imposibles
  (§9.4) ganan protagonismo.
- **Asociación auditable** (R-021): la vinculación smartphone-conductor-vehículo
  es un paso explícito del proceso de viaje (UC-018, RF-100/RF-107, RN-062/RN-064).

---

## 3. Relación con otras vistas

| Documento | Relación |
|-----------|----------|
| `architecture-overview.md` | Define los principios PA-01 a PA-08 y los Bounded Contexts. Esta vista detalla el subsistema de Telemetría. |
| `c4-containers.md` | Los contenedores Telemetry Ingress, Telemetry Processor y Almacén de Telemetría se describen aquí con mayor profundidad. |
| `data-architecture.md` | Define la estrategia de almacenamiento de datos de telemetría. |
| `integration-architecture.md` | Documenta la integración con dispositivos de telemetría y proveedores externos. |
| `security-architecture.md` | Define la autenticación de dispositivos y protección de mensajes. |

---

## 4. Flujo General

El flujo de telemetría sigue una secuencia lineal con puntos de decisión:

```text
Dispositivo de telemetría (MVP: smartphone — GPS/GNSS, cliente de rastreo móvil)
        │
        ▼
┌─────────────────────┐
│  Telemetry Ingress  │  Recepción, adaptación, validación inicial
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  Anti-Corruption    │  Aislamiento del protocolo del fabricante
│  Layer (ACL)        │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  Normalización      │  Conversión a modelo interno común
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  Deduplicación      │  Detección y eliminación de duplicados
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  Procesamiento      │  Posición, eventos, kilometraje
└─────────┬───────────┘
          │
          ├──► Actualización de posición → Visualización en mapa
          ├──► Detección de eventos → Alertas y notificaciones
          ├──► Cálculo de kilometraje → Operación / Finanzas
          │
          ▼
┌─────────────────────┐
│  Persistencia       │  Datos transaccionales, alta frecuencia, históricos
└─────────────────────┘
```

---

## 5. Telemetry Ingress

### 5.1 Responsabilidad

El Telemetry Ingress es el punto de entrada único para todos los mensajes provenientes de dispositivos de telemetría (MVP: smartphones; futuro: GPS dedicado y otros dispositivos). Sus responsabilidades son:

- **Recepción de mensajes:** Aceptar conexiones entrantes desde dispositivos IoT.
- **Identificación del dispositivo:** Resolver el identificador del dispositivo a un vehículo registrado.
- **Validación inicial:** Verificar que el mensaje contiene los campos mínimos requeridos.
- **Enrutamiento:** Dirigir el mensaje al adaptador de protocolo correspondiente.
- **Manejo de errores:** Rechazar mensajes inválidos sin bloquear el flujo.

### 5.2 Adaptadores de Protocolo

Cada origen de telemetría puede utilizar un protocolo diferente (TCP personalizado, HTTP, MQTT, etc.). El Telemetry Ingress implementa adaptadores que:

- Implementan el protocolo específico del fabricante o del cliente de rastreo.
- Extraen los campos brutos del mensaje.
- Convierten el mensaje a una estructura intermedia antes de pasarlo a la Anti-Corruption Layer.

> **MVP:** el smartphone transmite por HTTPS al contrato canónico propio
> (ADR-005), por lo que el adaptador para `MOBILE_GPS` es el contrato JSON de
> ingesta. La estructura multi-protocolo se conserva para fuentes futuras.

```mermaid
graph LR
    subgraph Dispositivos
        GPS_A["Fabricante A<br/>(TCP)"]
        GPS_B["Fabricante B<br/>(HTTP)"]
        GPS_C["Fabricante C<br/>(MQTT)"]
    end

    subgraph Telemetry Ingress
        Adapt_A["Adaptador A"]
        Adapt_B["Adaptador B"]
        Adapt_C["Adaptador C"]
    end

    subgraph ACL
        ACL["Anti-Corruption<br/>Layer"]
    end

    GPS_A -->|Trama A| Adapt_A
    GPS_B -->|Trama B| Adapt_B
    GPS_C -->|Trama C| Adapt_C

    Adapt_A -->|Mensaje intermedio| ACL
    Adapt_B -->|Mensaje intermedio| ACL
    Adapt_C -->|Mensaje intermedio| ACL
```

### 5.3 Aislamiento de Fabricantes

Los adaptadores encapsulan completamente el protocolo del fabricante. La lógica de negocio posterior (normalización, deduplicación, procesamiento) nunca accede directamente al formato original del dispositivo. Esto cumple directamente con **PA-01 (Desacoplamiento del fabricante GPS)**.

### 5.4 Validación Inicial

El Telemetry Ingress realiza únicamente validaciones de integridad básica:

| Validación | Acción ante fallo |
|------------|-------------------|
| Mensaje vacío o nulo | Rechazo con registro en log |
| Dispositivo no identificado | Rechazo con registro en log |
| Campos obligatorios ausentes | Rechazo con registro en log |
| Formato corrupto | Rechazo con registro en log |

> **Nota:** Validaciones de negocio (coordenadas fuera de rango, velocidad imposible, etc.) se realizan en la capa de Normalización.

### 5.5 Identificación del Dispositivo

Cada dispositivo de telemetría tiene un identificador único (IMEI, número de serie o ID del fabricante). El Telemetry Ingress mantiene un mapeo:

```text
Identificador del dispositivo → Vehículo registrado
```

En el MVP el dispositivo es el smartphone del conductor (`MOBILE_GPS`, ADR-011); la asociación smartphone-vehículo se gestiona de forma auditable (UC-018, RF-100, RN-062) y su correctitud es un riesgo explícito (R-021).

Si el dispositivo no está registrado, el mensaje se rechaza y se registra como evento de seguridad.

### 5.6 Manejo de Mensajes Inválidos

Los mensajes que no pasan la validación inicial se:

1. Registran en una cola de mensajes rechazados (o tabla de auditoría).
2. Se clasifican por tipo de error.
3. No bloquean el procesamiento de otros mensajes.
4. Generan métricas de calidad de datos por dispositivo/fabricante.

---

## 6. Anti-Corruption Layer (ACL)

### 6.1 Propósito

La Anti-Corruption Layer previene que los protocolos y formatos propietarios de los fabricantes GPS contaminen el dominio interno del SCTF. Implementa el principio **PA-01 (Desacoplamiento del fabricante GPS)**.

### 6.2 Funcionamiento

```text
Mensaje del adaptador (formato intermedio del fabricante)
        │
        ▼
┌─────────────────────────────┐
│  Anti-Corruption Layer      │
│                             │
│  1. Extrae campos brutos    │
│  2. Valida tipos de datos   │
│  3. Aplica reglas de        │
│     conversión por          │
│     fabricante              │
│  4. Genera modelo interno   │
│     normalizado             │
└─────────────┬───────────────┘
              │
              ▼
Mensaje normalizado (modelo interno SCTF)
```

### 6.3 Reglas de Conversión

Cada adaptador de la ACL define reglas de conversión específicas:

| Fabricante | Campo X | → | Campo Interno | Regla |
|------------|---------|---|---------------|-------|
| A | `lat` (grados×10⁶) | → | `latitude` | Dividir por 1.000.000 |
| B | `latitude` (decimal) | → | `latitude` | Sin cambio |
| C | `latitud` (grados-minutos) | → | `latitude` | Conversión DMS a decimal |

> **Nota:** Los ejemplos anteriores son ilustrativos. Las reglas concretas dependen de los fabricantes habilitados.

### 6.4 Evolucionabilidad (PA-07)

La ACL permite incorporar nuevos fabricantes GPS sin modificar la lógica de negocio:

1. Se crea un nuevo adaptador en el Telemetry Ingress.
2. Se definen las reglas de conversión en la ACL.
3. El resto del sistema opera sin cambios.

---

## 7. Normalización

### 7.1 Modelo Interno Común

Después de la ACL, todos los mensajes se representan en un modelo interno normalizado con los siguientes campos conceptuales:

| Campo | Tipo | Obligatorio | Descripción |
|-------|------|-------------|-------------|
| `timestamp` | DateTime + TZ | Sí | Fecha y hora del mensaje en origen (`t_dispositivo`; RF-048, RNF-067) |
| `received_at` | DateTime + TZ | Sí | Fecha y hora de recepción en el servidor (`t_recepcion`) — **campo crítico**: base de KPI-05 (latencia) y del orden temporal |
| `vehicle_id` | BIGINT | Sí | Identificador interno del vehículo |
| `device_id` | String | Sí | Identificador del dispositivo de telemetría |
| `latitude` | Decimal | Sí | Latitud en formato decimal |
| `longitude` | Decimal | Sí | Longitud en formato decimal |
| `speed` | Decimal | No | Velocidad instantánea (km/h) |
| `heading` | Decimal | No | Rumbo en grados (0-360) |
| `accuracy` | Decimal | Sí | Precisión del fix GPS (m) — obligatoria con fuente móvil (RF-104); base del filtrado RN-059/RF-105 |
| `battery_level` | Decimal | No | Nivel de batería del smartphone (%) — indicador de R-013 |
| `odometer` | Decimal | No | Odómetro reportado por el dispositivo (ausente con `MOBILE_GPS`) |
| `altitude` | Decimal | No | Altitud (m) |
| `motion` | Boolean | No | Indicador de movimiento reportado |
| `ignition` | Boolean | No | Estado de encendido (no disponible con `MOBILE_GPS`) |
| `events` | Array | No | Eventos detectados (GPIO, alarmas, etc.) |
| `connection_status` | Enum | No | Estado de conexión del dispositivo |
| `raw_payload` | String | Sí | Mensaje original completo (para auditoría) |

### 7.2 Reglas de Normalización

- **Timestamp:** Se valida que no sea futuro (con tolerancia configurable). Se convierte a UTC si es necesario.
- **Coordenadas:** Se valida que estén dentro de rangos geográficos razonables para el área operativa.
- **Velocidad:** Se valida que no supere un umbral máximo configurable.
- **Odómetro:** Se valida que sea monónoamente creciente (o se registre la discrepancia).

### 7.3 Campos Obligatorios vs. Opcionalidad

Los campos marcados como obligatorios deben estar presentes en todo mensaje válido. Los campos opcionales se ignoran si no están presentes, pero se preservan en el `raw_payload` para auditoría.

---

## 8. Deduplicación e Idempotencia

### 8.1 Problema

Los dispositivos GPS pueden retransmitir mensajes por:

- Pérdida de confirmación de recepción.
- Reintentos automáticos del dispositivo.
- Problemas de red que generan duplicación.

### 8.2 Estrategia de Deduplicación Canónica

Cada mensaje se identifica mediante **`id_mensaje` único global** (UUID o string ≤64 chars),
definido en el contrato de ingesta (`openapi.yaml` / `schema.md`). Este es el mecanismo
canónico de idempotencia (D-T03, `glossary.md` §5):

- `id_mensaje` repetido → clasificado `DUPLICADO`, cero efectos secundarios (RN-042).
- Índice único global `ux_msgs_id_mensaje` en BD garantiza la regla estructural.

> **Reconciliación con RF-102/RN-066 (idempotencia de ingesta, ADR-011 aprobada):**
> la clave semántica de una posición es **`deviceId + timestamp` de adquisición**.
> Con la fuente móvil (`MOBILE_GPS`), el cliente genera `id_mensaje` de forma
> **determinista** a partir de esa clave (p. ej., UUID v5 con namespace SCTF sobre
> `deviceId + timestamp`), de modo que retransmisiones del buffer offline producen
> el mismo `id_mensaje` y la deduplicación estructural por índice único cubre la
> regla semántica sin mecanismos duales.

### 8.3 Mensajes Fuera de Orden

Si un mensaje llega con un timestamp anterior al último procesado:

- **Dentro de la ventana de tolerancia:** Se procesa y se actualiza la posición si es más reciente en términos de secuencia.
- **Fuera de la ventana:** Se descarta como mensaje obsoleto y se registra en auditoría.

### 8.4 Diagrama de Deduplicación

```mermaid
flowchart TD
    A["Mensaje recibido"] --> B{"id_mensaje ya procesado?"}
    B -->|Sí| C["Clasificar DUPLICADO + descartar silenciosamente"]
    B -->|No| D{"Timestamp válido?"}
    D -->|No| E["Rechazar + registrar (INVALIDO)"]
    D -->|Sí| F{"Fuera de orden?"}
    F -->|Sí, dentro de ventana| G["Procesar + actualizar si más reciente"]
    F -->|Sí, fuera de ventana| H["Descartar obsoleto + auditar"]
    F -->|No| I["Procesar normalmente (VALIDO)"]
    I --> J["Registrar id_mensaje como procesado"]
    G --> J
```

---

## 9. Procesamiento

### 9.1 Actualización de Posición

Una vez normalizado y deduplicado el mensaje, el Telemetry Processor:

1. Actualiza la posición actual del vehículo en el Almacén de Telemetría.
2. Propaga la información de posición al dominio de Operación para visualización en mapa.
3. Registra el histórico de posiciones.

### 9.2 Detección de Eventos

El procesador interpreta los eventos reportados por el dispositivo:

| Evento | Acción |
|--------|--------|
| Encendido/Apagado | Actualizar estado del vehículo (si la fuente lo provee) |
| Desconexión del dispositivo | Registrar evento de seguridad |
| **Silencio prolongado del dispositivo** | Registrar hueco de telemetría (RF-101), alerta SIN_COMUNICACION y alimentar KPI-08 |
| **Hueco de telemetría (gap)** | Registrar intervalo ≥ 2× frecuencia nominal (**≥ 60 s** con 30 s — DA-004 resuelta) sin posiciones válidas (KPI-08) |

> **Fuera de alcance V1 (D-T04):** eventos de exceso de velocidad, pánico/SOS,
> entrada/salida de geocerca. Solo mención como evolución futura; no comprometidos en V1.

### 9.3 Cálculo de Kilometraje

La fuente oficial de kilometraje está definida en **ADR-001 (aprobada,
2026-08-28)**: jerarquía híbrida con odómetro físico como **ancla** en altas y
correcciones autorizadas, y entre anclas el kilometraje oficial se calcula por
**sumatoria de segmentos GPS** sobre posiciones válidas filtradas:

$$D = \sum_{i=1}^{n-1} d(P_i, P_{i+1}) \quad \text{(Haversine entre posiciones válidas consecutivas)}$$

> **Implicación MVP (ADR-011 aprobada):** con `MOBILE_GPS` el dispositivo **no
> reporta odómetro**, por lo que durante el MVP la ejecución práctica opera casi
> exclusivamente con la fuente `GPS_CALCULADO` (RN-061, RN-060), con umbrales de
> filtrado configurables (RF-105/RN-065). Se registran dos conceptos de distancia
> independientes: **planificada** (servicio de routing) y **real** (sumatoria GPS —
> RF-106), habilitando KPIs de desviación.

El kilometraje acumulado oficial (`vehiculos.odometro_actual_km`) es **monotónico** y
se actualiza **solo por el worker de telemetría** (o corrección auditada), validando
límites de salto razonables. La conciliación con el odómetro físico usa
`kilometraje_fuentes` y `conciliaciones_km` (DA-001/002 implementadas).

> **Nota:** La implementación soporta múltiples fuentes con reglas de conciliación
> (RN-057/058, RF-092..094).

### 9.4 Detección de Inconsistencias

El procesador detecta y registra:

| Inconsistencia | Acción |
|----------------|--------|
| Salto geográfico imposible | Registrar discrepancia, mantener última posición conocida |
| Velocidad incompatible con la ruta | Registrar advertencia |
| Odómetro decreciente | Registrar discrepancia |
| Coordenadas fuera del área operativa | Registrar evento |

### 9.5 Propagación hacia Operación

El Telemetry Processor comunica los resultados al dominio de Operación mediante:

- **Actualización de posición:** Para visualización en mapa en tiempo real.
- **Actualización de kilometraje:** Para mantenimiento y finanzas.
- **Eventos:** Para alertas y notificaciones.

La comunicación se realiza a través de contratos definidos, respetando **PA-05 (Separación de dominios)**.

---

## 10. Persistencia

### 10.1 Datos Transaccionales

Almacenan el estado actual y cambios de estado de los vehículos:

| Dato | Ubicación | Frecuencia de escritura |
|------|-----------|------------------------|
| Posición actual del vehículo | Almacén de Telemetría | Cada mensaje procesado |
| Estado del vehículo | OLTP | Cambios de estado |
| Kilometraje acumulado | OLTP | Cada mensaje procesado |

### 10.2 Datos de Alta Frecuencia

Almacenan el flujo continuo de posiciones y eventos:

| Dato | Ubicación | Frecuencia de escritura |
|------|-----------|------------------------|
| Posiciones históricas | Almacén de Telemetría | Cada mensaje procesado |
| Eventos de telemetría | Almacén de Telemetría | Cada evento detectado |
| Mensajes originales | Almacén de Telemetría | Cada mensaje recibido |

### 10.3 Datos Históricos

Almacenan resúmenes y agregaciones para consultas de largo alcance:

| Dato | Ubicación | Frecuencia de escritura |
|------|-----------|------------------------|
| Kilometraje diario por vehículo | Almacén de Telemetría | Diaria (batch) |
| Resúmenes de ruta | Almacén de Telemetría | Al finalizar viaje |
| Estadísticas de velocidad | Almacén de Telemetría | Diaria (batch) |

### 10.4 Diagrama de Persistencia

```mermaid
graph TB
    subgraph Telemetry Processor
        TP["Telemetry Processor"]
    end

    subgraph Persistencia
        TSDB["Almacén de Telemetría<br/>(Posiciones, eventos, histórico)"]
        OLTP["OLTP<br/>(Estado vehículo, kilometraje)"]
    end

    subgraph Consumidores
        Op["Dominio Operación"]
        Fin["Dominio Finanzas"]
        Mant["Dominio Mantenimiento"]
    end

    TP -->|Posiciones y eventos| TSDB
    TP -->|Estado y kilometraje| OLTP

    TSDB -->|Histórico de rutas| Op
    OLTP -->|Kilometraje actual| Op
    OLTP -->|Kilometraje para costos| Fin
    OLTP -->|Kilometraje para mantenimiento| Mant
```

---

## 11. Tolerancia a Fallos

### 11.1 Pérdida de Conexión del Dispositivo

Cuando un dispositivo pierde conectividad:

1. Los mensajes pendientes se acumulan en la memoria del dispositivo.
2. Al reconectar, el dispositivo retransmite los mensajes acumulados.
3. El Telemetry Ingress los recibe y procesa normalmente.
4. La deduplicación elimina los duplicados generados por la reconexión.
5. Se registra un evento de reconexión para auditoría.

> **Origen móvil (RNF-064, R-016):** el smartphone dispone de buffer local y
> retransmisión mediante el Traccar Client SDK (DA-012 resuelta); la ingesta es
> idempotente (RF-102/RN-066) y se valida con CA-032/CA-036.

### 11.1-bis Modos de fallo específicos del origen móvil (ADR-011)

| Fallo | Riesgo | Comportamiento del sistema |
|---|---|---|
| Teléfono sin batería / apagado | R-013 | Sin tramas → detección de silencio (RF-101) → alerta SIN_COMUNICACION; hueco registrado (KPI-08) |
| GPS desactivado | R-014 | Sin posiciones válidas → evento + alerta |
| SO suspende la app | R-015 | Hueco hasta que el usuario/SO la reactiva; validado en prueba de campo (CA-031) |
| App cerrada por el conductor | R-018 | Ídem silencio: detección + alerta |
| Precisión degradada | R-017 | Filtrado RN-059/060; posiciones dudosas no actualizan distancia |
| Asociación incorrecta | R-021 | Validación de asociación auditable (UC-018); detección de coherencia vehículo-viaje |

### 11.2 Mensaje Retrasado

Si un mensaje llega con un timestamp significativamente antiguo:

- **Dentro de la ventana de tolerancia:** Se procesa y se actualiza el histórico.
- **Fuera de la ventana:** Se descarta y se registra como obsoleto.

### 11.3 Mensaje Inválido

Los mensajes que no pasan la validación:

1. Se rechazan sin afectar otros mensajes.
2. Se registran en una tabla de auditoría de mensajes rechazados.
3. Generan métricas de calidad por dispositivo.

### 11.4 Fallo en el Procesamiento

Si el procesamiento de un mensaje falla:

1. El mensaje se reencola para reintento.
2. Se registra el error con el contexto completo.
3. Después de un número configurable de reintentos, se mueve a una cola de mensajes fallidos.
4. Los mensajes fallidos se revisan manualmente o se procesan con lógica de recuperación.

### 11.5 Duplicación

La deduplicación previene el procesamiento duplicado:

- Dentro de la ventana de deduplicación: Se descarta el duplicado.
- Fuera de la ventana: Se procesa normalmente (posible pérdida de datos).

---

## 12. Flujos Críticos

### 12.1 Flujo de Recepción de Telemetría

```mermaid
sequenceDiagram
    participant GPS as Dispositivo (MVP: smartphone)
    participant Ingress as Telemetry Ingress
    participant Adapt as Adaptador
    participant ACL as Anti-Corruption Layer
    participant Norm as Normalización
    participant Queue as Cola de Procesamiento

    GPS->>Ingress: Trama de telemetría
    Ingress->>Ingress: Identificar dispositivo
    alt Dispositivo no registrado
        Ingress-->>GPS: Rechazar (log de seguridad)
    else Dispositivo válido
        Ingress->>Adapt: Enviar a adaptador
        Adapt->>Adapt: Decodificar protocolo
        Adapt->>ACL: Mensaje intermedio
        ACL->>ACL: Extraer campos, convertir tipos
        ACL->>Norm: Mensaje normalizado
        Norm->>Norm: Validar campos obligatorios
        alt Mensaje inválido
            Norm->>Norm: Registrar rechazo
        else Mensaje válido
            Norm->>Queue: Encolar para procesamiento
        end
    end
```

### 12.2 Flujo de Procesamiento

```mermaid
sequenceDiagram
    participant Queue as Cola de Procesamiento
    participant Proc as Telemetry Processor
    participant TSDB as Almacén Telemetría
    participant OLTP as OLTP
    participant Op as Dominio Operación
    participant Mant as Dominio Mantenimiento

    Queue->>Proc: Mensaje normalizado
    Proc->>Proc: Deduplicación
    alt Duplicado detectado
        Proc->>Proc: Descartar silenciosamente
    else Mensaje único
        Proc->>Proc: Calcular kilometraje
        Proc->>TSDB: Almacenar posición y evento
        Proc->>OLTP: Actualizar estado y kilometraje
        Proc->>Op: Notificar posición actual
        alt Mantenimiento requerido
            Proc->>Mant: Notificar kilometraje
        end
    end
```

### 12.3 Flujo de Deduplicación

```mermaid
flowchart TD
    A["Mensaje normalizado"] --> B["Calcular clave de deduplicación"]
    B --> C{"¿Clave en ventana de deduplicación?"}
    C -->|No| D["Procesar mensaje"]
    C -->|Sí| E{"¿Es retransmisión válida?"}
    E -->|Sí| F["Descartar duplicado"]
    E -->|No| G["Procesar como nuevo"]
    D --> H["Registrar en ventana"]
    G --> H
    F --> I["Registrar evento de duplicación"]
```

---

## 13. Decisiones Relacionadas

| ID | Decisión | Impacto en Telemetría |
|----|----------|----------------------|
| **ADR-011** | Fuente de telemetría móvil (**aprobada**: smartphone + app React Native + Traccar Client SDK, VT-TELE-001) | Define el origen de las tramas en el MVP; introduce fallos propios (§11.1-bis) y `tipo_fuente`. |
| **ADR-001** | Fuente oficial de kilometraje (**aprobada**: híbrida jerárquica; en MVP opera con `GPS_CALCULADO`) | El kilometraje de telemetría es la fuente de facto entre anclas físicas (§9.3). |
| **DA-002** | Conciliación de kilometraje (**implementada**) | `kilometraje_fuentes` + `conciliaciones_km` resuelven discrepancias entre fuentes. |
| **DA-004** | Frecuencia de telemetría (**resuelta: 30 s nominal**) | Define la frecuencia de transmisión esperada y el umbral de hueco (2× = 60 s). |
| **DA-005** | Capacidad inicial | Define el número de vehículos y mensajes/día que el subsistema debe soportar (120 pos/h/dispositivo de referencia). |
| **DA-006** | Definición de "tiempo real" (**resuelta: X = 5 s p95**, ADR-009) | SLA de latencia desde recepción hasta disponibilidad para consultas; polling 5–10 s. |
| **DA-007** | Política de retención de datos | Define cuánto tiempo se conservan las posiciones históricas y eventos (chunking/compresión TimescaleDB). |
| **DA-010** | Monolito modular vs. microservicios (ADR-004) | Telemetry Ingress y Telemetry Processor viven en el monolito modular (NestJS) con cola Redis/BullMQ. |
| **ADR-003 (revisada)** | Tecnología de almacenamiento de telemetría (**PostgreSQL + TimescaleDB**) | Hypertables con chunking, compresión y retención nativas. |
| **DA-012** | Tecnología del cliente móvil (**resuelta: React Native + Traccar Client SDK**) | App propietaria mínima; ingesta directa sin Traccar Server. |

---

## 14. Consideraciones de Evolución

La arquitectura de telemetría está diseñada para evolucionar conforme a **PA-07 (Evolucionabilidad)**:

- **Nuevas fuentes de telemetría:** el smartphone (`MOBILE_GPS`) es solo la
  primera instancia de `DispositivoTelemetria`; GPS dedicado
  (`DEDICATED_GPS`) y otros dispositivos se incorporan como nuevos
  adaptadores sin modificar la lógica de negocio (ADR-011).
- **Nuevos fabricantes GPS:** Se agregan adaptadores sin modificar la lógica de negocio.
- **Nuevos tipos de sensores:** La ACL y el modelo normalizado pueden extenderse con nuevos campos.
- **Sensores avanzados (combustible, temperatura, puertas):** Se integran como nuevos tipos de eventos en el mismo flujo.
- **Mayor volumen:** El diseño de colas y procesamiento asíncrono permite escalar horizontalmente.
- **Optimización de rutas:** Puede consumir el histórico de posiciones del Almacén de Telemetría.
- **App móvil nativa:** Consumirá las mismas APIs que la Web Application para posicionamiento.

---

## 15. Inconsistencias o Decisiones que Requieren Revisión

> **Actualización 2026-08-28:** las dependencias señaladas en versiones anteriores
> quedaron resueltas con la aprobación de la arquitectura MVP:
>
> 1. **DA-001 / DA-002 (Kilometraje):** resueltas e implementadas — fuente híbrida
>    jerárquica (ADR-001 aprobada) con `kilometraje_fuentes` y `conciliaciones_km`.
>
> 2. **DA-004 / DA-006 (Frecuencia y "tiempo real"):** resueltas — frecuencia
>    nominal 30 s (VT-TELE-001) y SLA p95 < 5 s (ADR-009); la ventana/umbral de
>    hueco es 2× = 60 s.
>
> 3. **Almacenamiento:** ADR-003 revisada — PostgreSQL + TimescaleDB hypertables;
>    el detalle de esquema se desarrolla en `05-base-datos/`.
