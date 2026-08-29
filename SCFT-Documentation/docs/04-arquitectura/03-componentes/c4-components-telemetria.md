```markdown
# C4 Components — Telemetría
## c4-components-telemetria.md

**Bounded Context:** Telemetría  
**Versión:** 1.0  
**Estado:** Finalizado (v2.0)  
**Fecha:** Agosto 2026  
**Relacionado con:** architecture-overview.md · Análisis del Sistema (R-001 a R-004, R-007) · Principios PA-01 y PA-02

---

## 1. Propósito

Este documento describe los **componentes internos** del Bounded Context de Telemetría (C4 Level 3).  

Su objetivo es definir con claridad:

- Cómo se reciben, validan, normalizan y procesan los mensajes de los dispositivos GPS/GPRS.
- Cómo se garantiza la idempotencia y la tolerancia a datos imperfectos.
- Cómo se actualiza la posición y el kilometraje de forma segura.
- Los límites de responsabilidad de cada componente y sus contratos de comunicación.

Este nivel de detalle permite diseñar, implementar y probar el flujo de telemetría de forma independiente del resto del sistema.

---

## 2. Diagrama de Componentes

```mermaid
graph TB
    subgraph "Telemetry Ingress"
        Adapter["Protocol Adapter<br/>(por fabricante o genérico)"]
        Receiver["Message Receiver"]
    end

    subgraph "Telemetry Processor"
        Validator["Message Validator"]
        Deduplicator["Deduplicator / Idempotency"]
        Normalizer["Normalizer"]
        PositionUpdater["Position Updater"]
        KmProcessor["Kilometraje Processor"]
        EventDetector["Event Detector"]
    end

    subgraph "Persistencia Telemetría"
        TSDB["Telemetry Store<br/>(Time-Series)"]
        RawStore["Raw Message Store<br/>(opcional – auditoría)"]
    end

    subgraph "Integración con otros Bounded Contexts"
        VehicleGateway["Vehicle Gateway<br/>(hacia Operación Logística)"]
        AlertGateway["Alert Gateway<br/>(hacia Mantenimiento / Notificaciones)"]
    end

    GPS["Dispositivos GPS/GPRS"] -->|Trama cruda| Adapter
    Adapter --> Receiver
    Receiver --> Validator
    Validator --> Deduplicator
    Deduplicator --> Normalizer
    Normalizer --> PositionUpdater
    Normalizer --> KmProcessor
    Normalizer --> EventDetector

    PositionUpdater --> TSDB
    KmProcessor --> TSDB
    EventDetector --> TSDB
    Receiver --> RawStore

    PositionUpdater --> VehicleGateway
    KmProcessor --> VehicleGateway
    EventDetector --> AlertGateway
```

---

## 3. Descripción de cada componente

| Componente | Responsabilidad principal |
|------------|---------------------------|
| **Protocol Adapter** | Traduce la trama específica del fabricante (o protocolo genérico) a un formato interno canónico. Implementa el Anti-Corruption Layer (PA-01). |
| **Message Receiver** | Punto de entrada del mensaje ya adaptado. Registra la recepción (timestamp de llegada) y lo entrega al pipeline de procesamiento. |
| **Message Validator** | Verifica integridad básica: identificador de dispositivo, formato de coordenadas, rangos válidos, presencia de campos obligatorios. |
| **Deduplicator / Idempotency** | Detecta mensajes duplicados (por ID de mensaje + dispositivo o por hash + ventana temporal) y descarta o marca como ya procesados. |
| **Normalizer** | Convierte el mensaje validado al modelo de dominio interno de Telemetría (posición, kilometraje, eventos, metadatos). |
| **Position Updater** | Actualiza la última posición válida del vehículo y registra el histórico de posiciones. |
| **Kilometraje Processor** | Evalúa y, si corresponde, actualiza el kilometraje operativo según las reglas de la fuente oficial (DA-001 / DA-002). |
| **Event Detector** | Detecta condiciones relevantes (pérdida de comunicación, exceso de velocidad futuro, eventos de dispositivo, etc.) y genera eventos de dominio. |
| **Telemetry Store** | Almacén optimizado para datos de alta frecuencia (posiciones, mensajes, eventos). |
| **Raw Message Store** | (Opcional) Conserva la trama original por un periodo limitado para auditoría y depuración. |
| **Vehicle Gateway** | Interfaz de salida hacia el Bounded Context de Operación Logística (actualización de posición y kilometraje oficial). |
| **Alert Gateway** | Interfaz de salida hacia el sistema de alertas / notificaciones. |

---

## 4. Responsabilidades y límites

### Dentro del Bounded Context de Telemetría
- Recepción y adaptación de protocolos.
- Validación, deduplicación y normalización.
- Persistencia del histórico de telemetría.
- Cálculo/actualización de posición y kilometraje **según las reglas definidas**.
- Generación de eventos de telemetría.

### Fuera de este Bounded Context (no debe hacer)
- Cambiar el estado operativo del vehículo (Disponible / En Ruta / etc.) → responsabilidad de Operación Logística.
- Decidir la fuente oficial de kilometraje → se define en ADR-001.
- Generar alertas de mantenimiento preventivo → Mantenimiento.
- Calcular rentabilidad o costos → Finanzas.
- Autenticar usuarios o gestionar permisos → Identidad y Acceso.

---

## 5. Interfaces / Contratos principales

### Entrada
- **Trama cruda** desde dispositivos GPS/GPRS (a través del Protocol Adapter).
- Configuración de dispositivos y mapeo dispositivo ↔ vehículo (leída desde Operación Logística o configuración).

### Salida
- **Posición actualizada** → Vehicle Gateway
- **Kilometraje candidato / oficial** → Vehicle Gateway
- **Eventos de telemetría** (comunicación perdida, datos inválidos, etc.) → Alert Gateway
- Consultas de histórico de posiciones y kilometraje (para mapa y reportes)

### Contrato interno canónico (ejemplo conceptual)
```text
TelemetryMessage {
  deviceId
  vehicleId          // resuelto por el adapter o lookup
  messageId          // para idempotencia
  deviceTimestamp
  receivedTimestamp
  latitude
  longitude
  speed?
  heading?
  odometer?          // si el dispositivo lo envía
  rawPayload         // opcional, para auditoría
  qualityFlags
}
```

---

## 6. Dependencias

| Tipo | Dependencia | Descripción |
|------|-------------|-------------|
| **Externa** | Dispositivos GPS/GPRS | Fuente de datos. Protocolos heterogéneos. |
| **Externa** | Proveedor de Mapas | Solo para visualización (no pertenece a este contexto). |
| **Interna** | Operación Logística | Resolución dispositivo → vehículo y actualización de posición/kilometraje oficial. |
| **Interna** | Mantenimiento / Alertas | Recepción de eventos de telemetría relevantes. |
| **Interna** | Configuración | Parámetros de validación, ventanas de deduplicación, umbrales de comunicación. |

---

## 7. Consideraciones de diseño y riesgos

| Riesgo / Consideración | Mitigación arquitectónica |
|------------------------|---------------------------|
| Protocolos de fabricantes distintos | Protocol Adapter por fabricante + formato canónico interno (PA-01). |
| Mensajes duplicados | Deduplicator con clave (deviceId + messageId) o hash + ventana temporal. |
| Mensajes fuera de secuencia o retrasados | Se procesan con su `deviceTimestamp`. La “última posición válida” se decide por reglas de negocio, no solo por orden de llegada. |
| Datos inválidos o incompletos | Message Validator + flags de calidad. No se actualiza el kilometraje operativo con datos inválidos. |
| Alto volumen | Procesamiento asíncrono, almacén time-series, posible particionado por vehículo o tiempo. |
| Pérdida de conectividad | Event Detector genera evento de “sin comunicación” después del umbral configurado. |
| Crecimiento del histórico | Política de retención (DA-007) + posible archivado/cold storage. |

---

## 8. Decisiones relacionadas

Estado tras la aprobación de la arquitectura MVP (2026-08-28):

| ID | Decisión | Impacto en componentes |
|----|----------|------------------------|
| **DA-001 / DA-002** | ✅ Resueltas: fuente híbrida jerárquica (ADR-001) + conciliación implementada | Define la lógica exacta del **Kilometraje Processor** (sumatoria de segmentos GPS filtrados en el MVP). |
| **DA-004** | ✅ Resuelta: frecuencia nominal **30 s** (VT-TELE-001) | Dimensionamiento del pipeline y del Telemetry Store (≈ 96 000 posiciones/día con 100 vehículos). |
| **DA-006** | ✅ Resuelta: p95 < 5 s (ADR-009) | SLA del Position Updater hasta la visualización en mapa. |
| **DA-007** | Política de retención | Diseño del Telemetry Store y del Raw Message Store (chunking/compresión TimescaleDB). |
| **ADR-003 (revisada)** | ✅ Almacenamiento: PostgreSQL + TimescaleDB hypertables | Tecnología concreta del Telemetry Store decidida. |

---

## 9. Próximos pasos

1. Validar este diagrama de componentes con el equipo.
2. Detallar el contrato canónico de `TelemetryMessage` (RF-104, RFC 6-api).
3. Implementar las reglas del **Kilometraje Processor** según ADR-001 (aprobada) con umbrales configurables (RF-105).
4. Detallar el esquema de hypertables en `05-base-datos/` (Fase 5).
5. Diseñar las pruebas de carga y de escenarios de mensajes desordenados/duplicados.

---

**Fin del documento — c4-components-telemetria.md**  
*Estado: Borrador para validación*
```
