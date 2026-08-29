# Contratos de Eventos de Dominio — SCTF

> **Fase:** 06. API
> **Versión:** 1.0-draft
> **Entradas:** `domain-model.md`, `architecture-overview.md`, `schema.md`
> **Patrón:** Eventos de dominio asíncronos (PA-05, Separación de dominios)

---

## 1. Propósito

Este documento define los eventos de dominio que facilitan la comunicación
desacoplada entre Bounded Contexts del SCTF. Los eventos son publicados
por un contexto y consumidos por otros sin acoplamiento directo.

> **Nota:** En V1 se implementan como **mensajes en cola** (ej: PostgreSQL LISTEN/NOTIFY
> o cola simple). Si la complejidad crece, se migrará a un broker de eventos
> (ej: RabbitMQ, Kafka) — DA-010.

---

## 2. Convenciones

### 2.1 Estructura de Evento

```json
{
  "eventId": "uuid-v4",
  "eventType": "viaje.finalizado",
  "eventVersion": "1.0",
  "timestamp": "2026-08-26T14:30:00Z",
  "correlationId": "uuid-v4",
  "source": "operacion",
  "data": { ... }
}
```

| Campo | Tipo | Descripción |
|---|---|---|
| `eventId` | `uuid` | Identificador único del evento |
| `eventType` | `string` | Tipo del evento (dominio.acción) |
| `eventVersion` | `string` | Versión del contrato |
| `timestamp` | `datetime` | Momento de emisión (ISO 8601 UTC) |
| `correlationId` | `uuid` | Trazabilidad entre componentes (RNF-048) |
| `source` | `string` | Bounded Context que emite el evento |
| `data` | `object` | Payload del evento |

### 2.2 Naming de Eventos

```text
{dominio}.{entidad}.{acción}
```

Ejemplos:
- `viaje.finalizado`
- `vehiculo.estado_cambiado`
- `telemetria.posicion_actualizada`
- `mantenimiento.vencimiento_detectado`

---

## 3. Eventos por Bounded Context

### 3.1 Operación Logística → Otros Contextos

#### `viaje.programado`
**Emisor:** Operación Logística
**Consumidores:** Mantenimiento, Finanzas

```json
{
  "eventType": "viaje.programado",
  "data": {
    "viajeId": 12345,
    "vehiculoId": 100,
    "conductorId": 200,
    "origen": "Bogotá",
    "destino": "Medellín",
    "fechaInicio": "2026-08-27T08:00:00Z",
    "fleteBruto": 1500000
  }
}
```

**Uso:**
- Mantenimiento: Verificar planes preventivos próximos a vencer.
- Finanzas: Preparar estructura de imputación.

#### `viaje.iniciado`
**Emisor:** Operación Logística
**Consumidores:** Telemetría, Mantenimiento

```json
{
  "eventType": "viaje.iniciado",
  "data": {
    "viajeId": 12345,
    "vehiculoId": 100,
    "conductorId": 200,
    "kmInicial": 45000.5,
    "fechaInicio": "2026-08-27T08:15:00Z"
  }
}
```

**Uso:**
- Telemetria: Iniciar tracking del viaje.
- Mantenimiento: Registrar km inicial para planes.

#### `viaje.finalizado`
**Emisor:** Operación Logística
**Consumidores:** Finanzas, Telemetría, Mantenimiento

```json
{
  "eventType": "viaje.finalizado",
  "data": {
    "viajeId": 12345,
    "vehiculoId": 100,
    "conductorId": 200,
    "kmInicial": 45000.5,
    "kmFinal": 45150.2,
    "fechaInicio": "2026-08-27T08:15:00Z",
    "fechaFinReal": "2026-08-27T14:30:00Z",
    "fleteBruto": 1500000
  }
}
```

**Uso:**
- Finanzas: Consolidar gastos, calcular indicadores (RF-044).
- Telemetría: Calcular kilometraje del viaje.
- Mantenimiento: Actualizar odómetro y evaluar planes.

#### `vehiculo.estado_cambiado`
**Emisor:** Operación Logística
**Consumidores:** Telemetría, Mantenimiento, Auditoría

```json
{
  "eventType": "vehiculo.estado_cambiado",
  "data": {
    "vehiculoId": 100,
    "estadoAnterior": "DISPONIBLE",
    "estadoNuevo": "EN_RUTA",
    "motivo": "Inicio de viaje #12345",
    "cambiadoPor": 50
  }
}
```

**Uso:**
- Telemetría: Ajustar comportamiento según estado.
- Mantenimiento: Evaluar alertas de mantenimiento.
- Auditoría: Registrar cambio de estado.

---

### 3.2 Telemetría → Otros Contextos

#### `telemetria.posicion_actualizada`
**Emisor:** Telemetría
**Consumidores:** Operación Logística

```json
{
  "eventType": "telemetria.posicion_actualizada",
  "data": {
    "vehiculoId": 100,
    "lat": 4.7110,
    "lng": -74.0721,
    "velocidadKmh": 65.5,
    "tDispositivo": "2026-08-27T14:30:00Z",
    "tRecepcion": "2026-08-27T14:30:02Z"
  }
}
```

**Uso:**
- Operación: Actualizar posición en mapa (RF-053).

#### `telemetria.kilometraje_actualizado`
**Emisor:** Telemetría
**Consumidores:** Mantenimiento, Finanzas

> Con la fuente MVP `MOBILE_GPS` (ADR-011 aprobada) la fuente operativa es
> `GPS_CALCULADO` (ADR-001 aprobada): suma de segmentos GPS filtrados.

```json
{
  "eventType": "telemetria.kilometraje_actualizado",
  "data": {
    "vehiculoId": 100,
    "kmAnterior": 45000.5,
    "kmActual": 45050.3,
    "fuente": "GPS_CALCULADO",
    "timestamp": "2026-08-27T14:30:00Z"
  }
}
```

**Uso:**
- Mantenimiento: Evaluar planes preventivos (RF-063).
- Finanzas: Calcular costo/ingreso por km (RF-043/044).

#### `telemetria.dispositivo_sin_comunicacion`
**Emisor:** Telemetría
**Consumidores:** Auditoría

```json
{
  "eventType": "telemetria.dispositivo_sin_comunicacion",
  "data": {
    "dispositivoId": 500,
    "vehiculoId": 100,
    "ultimaComunicacion": "2026-08-27T14:00:00Z",
    "minutosSinComunicacion": 30
  }
}
```

**Uso:**
- Auditoría: Generar alerta `SIN_COMUNICACION` (RF-070).
- Monitoreo: Marcar el vehículo como sin comunicación (RF-057).

#### `telemetria.hueco_detectado` (ADR-011 aprobada, VT-TELE-001)
**Emisor:** Telemetría
**Consumidores:** Auditoría, Operación

> Evento formalizado por la fuente móvil (smartphone — ADR-011 **aprobada tras la
> prueba de campo VT-TELE-001**): registra huecos de telemetría (gaps) definidos
> como intervalos **≥ 60 s** (2× frecuencia nominal de 30 s — DA-004 resuelta)
> sin posiciones válidas durante operación. Alimenta KPI-08 (duración de huecos)
> y la detección de silencio del dispositivo (RF-101).

```json
{
  "eventType": "telemetria.hueco_detectado",
  "data": {
    "dispositivoId": 500,
    "vehiculoId": 100,
    "ultimaPosicion": "2026-08-27T14:05:00Z",
    "primeraPosicionPosterior": "2026-08-27T14:21:00Z",
    "duracionSegundos": 960,
    "posicionesRetransmitidas": 27
  }
}
```

**Uso:**
- Auditoría: Registrar el hueco para métricas (KPI-08).
- Operación: Visibilizar cobertura parcial en reconstrucción de ruta (RF-097).

---

### 3.3 Mantenimiento → Otros Contextos

#### `mantenimiento.vencimiento_detectado`
**Emisor:** Mantenimiento
**Consumidores:** Auditoría

```json
{
  "eventType": "mantenimiento.vencimiento_detectado",
  "data": {
    "vehiculoId": 100,
    "planId": 300,
    "nombreTarea": "Cambio de aceite",
    "tipo": "MANT_PROXIMO",
    "kmActual": 45050.3,
    "kmVencimiento": 45000.0,
    "fechaVencimiento": "2026-08-26"
  }
}
```

**Uso:**
- Auditoría: Generar alerta `MANT_PROXIMO` o `MANT_VENCIDO` (RF-070).

#### `mantenimiento.registrado`
**Emisor:** Mantenimiento
**Consumidores:** Auditoría

```json
{
  "eventType": "mantenimiento.registrado",
  "data": {
    "mantenimientoId": 400,
    "vehiculoId": 100,
    "planId": 300,
    "tipo": "Cambio de aceite",
    "kmAlMomento": 45050.3,
    "realizadoEn": "2026-08-27T10:00:00Z"
  }
}
```

**Uso:**
- Auditoría: Registrar mantenimiento realizado.

---

### 3.4 Finanzas → Otros Contextos

#### `finanzas.cierre_financiero`
**Emisor:** Finanzas
**Consumidores:** Auditoría

```json
{
  "eventType": "finanzas.cierre_financiero",
  "data": {
    "viajeId": 12345,
    "cerradoPor": 60,
    "timestamp": "2026-08-28T09:00:00Z",
    "indicadores": {
      "costoTotal": 850000,
      "margenNeto": 650000,
      "margenPorcentual": 0.4333
    }
  }
}
```

**Uso:**
- Auditoría: Registrar cierre financiero (ADR-010).

#### `finanzas.reapertura_autorizada`
**Emisor:** Finanzas
**Consumidores:** Auditoría, Operación

```json
{
  "eventType": "finanzas.reapertura_autorizada",
  "data": {
    "viajeId": 12345,
    "autorizadoPor": 61,
    "segundoAutorizadorId": 62,
    "timestamp": "2026-08-29T10:15:00Z",
    "motivo": "Flete bruto corregido tras conciliación con cliente",
    "camposModificados": [
      { "campo": "fleteBruto", "valorAnterior": 1500000, "valorNuevo": 1600000 }
    ],
    "recalculoDisparado": true
  }
}
```

**Uso:**
- Auditoría: Registrar reapertura y recálculo post-cierre (RN-055/056, ADR-010).
- Operación: Invalidar indicadores materializados hasta el recálculo.

#### `finanzas.imputacion_ejecutada`
**Emisor:** Finanzas
**Consumidores:** Auditoría

```json
{
  "eventType": "finanzas.imputacion_ejecutada",
  "data": {
    "imputacionId": 700,
    "gastoFijoId": 800,
    "viajeId": 12345,
    "reglaId": 900,
    "reglaVersion": 1,
    "periodo": "2026-08-01",
    "montoImputado": 25000.00
  }
}
```

**Uso:**
- Auditoría: Registrar imputación ejecutada.

---

## 4. Matriz de Publicación/Suscripción

| Evento | Publicador | Suscriptor 1 | Suscriptor 2 | Suscriptor 3 |
|---|---|---|---|---|
| `viaje.programado` | Operación | Mantenimiento | Finanzas | — |
| `viaje.iniciado` | Operación | Telemetría | Mantenimiento | — |
| `viaje.finalizado` | Operación | Finanzas | Telemetría | Mantenimiento |
| `vehiculo.estado_cambiado` | Operación | Telemetría | Mantenimiento | Auditoría |
| `telemetria.posicion_actualizada` | Telemetría | Operación | — | — |
| `telemetria.kilometraje_actualizado` | Telemetría | Mantenimiento | Finanzas | — |
| `telemetria.dispositivo_sin_comunicacion` | Telemetría | Auditoría | Operación | — |
| `telemetria.hueco_detectado` | Telemetría | Auditoría | Operación | — |
| `mantenimiento.vencimiento_detectado` | Mantenimiento | Auditoría | — | — |
| `mantenimiento.registrado` | Mantenimiento | Auditoría | — | — |
| `finanzas.cierre_financiero` | Finanzas | Auditoría | — | — |
| `finanzas.reapertura_autorizada` | Finanzas | Auditoría | Operación | — |
| `finanzas.imputacion_ejecutada` | Finanzas | Auditoría | — | — |

---

## 5. Consistencia Eventual

### 5.1 Garantías

| Garantía | Implementación |
|---|---|
| **Entrega al menos una vez** | Cola con reintentos + idempotencia en consumidor |
| **Orden dentro de un aggregate** | Sequence number por aggregate root |
| **Idempotencia** | `eventId` único; consumidor verifica si ya procesó |
| **Tolerancia a fallos** | Mensajes fallidos van a DLQ (Dead Letter Queue) |

### 5.2 Patrón de Consumo

```sql
-- Tabla de eventos procesados (consumidor)
CREATE TABLE eventos_procesados (
    event_id UUID PRIMARY KEY,
    procesado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

```sql
-- Consumo idempotente
INSERT INTO eventos_procesados (event_id)
VALUES ($1)
ON CONFLICT DO NOTHING
RETURNING event_id;
-- Si retorna 0 filas, el evento ya fue procesado
```

---

## 6. Evolución de Contratos

### 6.1 Versionado

- Cada evento tiene `eventVersion` (ej: "1.0").
- Nuevos campos se agregan como **opcionales** (nunca se eliminan).
- Campos obsoletos se marcan `deprecated: true` en la documentación.

### 6.2 Compatibilidad

| Cambio | Compatibilidad |
|---|---|
| Agregar campo opcional | ✅ Compatible |
| Agregar campo requerido | ❌ Breaking (nueva versión mayor) |
| Eliminar campo | ❌ Breaking (nueva versión mayor) |
| Cambiar tipo de campo | ❌ Breaking (nueva versión mayor) |

---

## 7. Documentos Relacionados

| Documento | Contenido |
|---|---|
| `../02-analisis/domain-model.md` | Flujos de datos entre contextos (§5) |
| `../04-arquitectura/architecture-overview.md` | PA-05 (Separación de dominios) |
| `../05-base-datos/schema.md` | Modelo de base de datos |
| `../04-arquitectura/04-vistas-especializadas/integration-architecture.md` | Integraciones con sistemas externos |
| `../04-arquitectura/04-vistas-especializadas/telemetria-architecture.md` | Flujo de telemetría |