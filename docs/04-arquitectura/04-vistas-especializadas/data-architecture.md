# Arquitectura de Datos

**Producto:** Sistema de Control y Telemetría de Flotas (SCTF)  
**Versión:** 1.0  
**Estado:** Finalizado (v2.0)  
**Fecha:** Agosto 2026  
**Nivel:** Vista especializada de arquitectura

---

## 1. Objetivo

Este documento define la estrategia de almacenamiento, gestión y flujo de datos del SCTF. Establece los principios de datos, los tipos de almacenamiento, el ownership por dominio, las reglas de acceso, retención, backup y auditoría.

La arquitectura de datos debe soportar los tres tipos de información críticos del sistema:

- **Datos transaccionales:** Vehículos, conductores, viajes, gastos, ingresos, mantenimiento.
- **Datos de telemetría:** Posiciones, eventos, mensajes de alta frecuencia.
- **Archivos:** Fotografías de evidencia, documentos de mantenimiento, comprobantes.

---

## 2. Alcance

Este documento cubre:

- Principios de datos aplicables a todo el sistema.
- Tipos de almacenamiento y su función.
- Datos transaccionales por dominio.
- Datos de telemetría y su ciclo de vida.
- Archivos y evidencias.
- Ownership de datos por Bounded Context.
- Reglas de acceso entre dominios.
- Retención de datos.
- Backup y recuperación.
- Auditoría y trazabilidad.

**No cubre:**

- Esquemas de base de datos específicos (tablas, columnas, índices).
- Decisiones tecnológicas de almacenamiento (DA-011).
- Definiciones de RTO/RPO (pendientes).

---

## 3. Relación con otras vistas

| Documento | Relación |
|-----------|----------|
| `architecture-overview.md` | Define los principios PA-03, PA-04, PA-05, PA-06. Esta vista detalla cómo se aplican a los datos. |
| `telemetria-architecture.md` | Define el flujo de telemetría. Esta vista documenta dónde y cómo se persisten los datos de telemetría. |
| `security-architecture.md` | Define la protección de datos. Esta vista define qué datos existen y quién es dueño de ellos. |
| `deployment-architecture.md` | Define dónde se despliegan los almacenes de datos. |

---

## 4. Principios de Datos

Los siguientes principios guían toda la arquitectura de datos del SCTF:

| ID | Principio | Descripción |
|----|-----------|-------------|
| **PD-01** | **Integridad** | Los datos deben ser precisos y consistentes. Las restricciones de integridad se aplican en la capa de persistencia. |
| **PD-02** | **Trazabilidad** | Todo cambio relevante debe poder reconstruirse a partir de su historial. Aplica especialmente a datos financieros (PA-03). |
| **PD-03** | **Consistencia** | Los datos deben ser consistentes dentro de cada dominio. La consistencia entre dominios se garantiza mediante contratos y conciliación. |
| **PD-04** | **Auditabilidad** | Toda modificación de estado, configuración o datos financieros debe quedar registrada con timestamp, usuario y valores anteriores/posteriores. |
| **PD-05** | **Separación de dominios** | Cada dominio es dueño de sus datos. Un dominio no consulta directamente las tablas internas de otro dominio (PA-05). |
| **PD-06** | **Fuente única de verdad** | Para cada concepto crítico (kilometraje, estado del vehículo, estado del viaje) debe existir una fuente oficial (PA-04). |
| **PD-07** | **Retención** | Los datos se conservan durante el periodo definido políticamente. Los datos de telemetría de alta frecuencia se purgan o archivan según la política de retención. |

---

## 5. Tipos de Almacenamiento

El SCTF utiliza tres tipos de almacenamiento, cada uno con una función específica:

```mermaid
graph TB
    subgraph SCTF
        App["Application Services"]
        DomainOp["Domain Service Operación"]
        DomainFin["Domain Service Finanzas"]
        DomainMaint["Domain Service Mantenimiento"]
        TelProc["Telemetry Processor"]
    end

    subgraph Almacenamiento
        OLTP["OLTP<br/>(Base de Datos Relacional)"]
        TSDB["Almacén de Telemetría<br/>(Almacén de alta frecuencia)"]
        FS["Almacenamiento de Archivos<br/>(Object Storage)"]
    end

    DomainOp --> OLTP
    DomainFin --> OLTP
    DomainMaint --> OLTP
    App --> OLTP

    TelProc --> TSDB
    TelProc --> OLTP

    DomainOp --> FS
    DomainMaint --> FS
```

### 5.1 OLTP (Base de Datos Relacional)

**Función:** Almacenar datos transaccionales con integridad referencial y soporte para transacciones ACID.

**Contenido:**

- Vehículos, conductores, viajes, usuarios.
- Ingresos, gastos variables, gastos fijos, imputaciones.
- Planes de mantenimiento, órdenes de trabajo.
- Configuración del sistema, catálogos.
- Registro de auditoría.

**Características:**

- Escrituras frecuentes y concurrentes.
- Consultas transaccionales y reportes.
- Integridad referencial estricta.

> **Nota:** La tecnología concreta del OLTP se definirá al resolverse DA-010 (la DA-011 de almacenamiento de telemetría quedó superada por ADR-003).

### 5.2 Almacén de Telemetría

**Función:** Almacenar datos de alta frecuencia provenientes de dispositivos de telemetría (MVP: smartphone del conductor — ADR-011, aprobada; frecuencia nominal 30 s).

**Contenido:**

- Posiciones históricas de vehículos.
- Mensajes originales de telemetría.
- Eventos de telemetría (silencio, huecos, datos inválidos, reconexiones).
- Kilometraje calculado.

**Características:**

- Escrituras frecuentes (120 posiciones/hora por dispositivo; ≈ 96 000/día con 100 vehículos).
- Lecturas para visualización en mapa (SLA p95 < 5 s — ADR-009) y reportes históricos.
- Retención limitada (política pendiente: DA-007).
- Modelo de datos optimizado para series de tiempo.

> **Nota (actualizada 2026-08-28):** tecnología decidida por **ADR-003 (revisada)**:
> **PostgreSQL + TimescaleDB hypertables** con chunking, compresión nativa y
> retención vía `drop_chunks` (sustituye el particionado declarativo mensual y
> pg_partman). Timestamps en UTC; dual timestamp `timestamp`/`received_at` intacto.

### 5.3 Almacenamiento de Archivos (Object Storage)

**Función:** Almacenar archivos binarios que no se ajustan a un modelo relacional.

**Contenido:**

- Fotografías de evidencia de gastos (vales, comprobantes).
- Documentos de mantenimiento.
- Evidencias fotográficas de estado de vehículos.
- Cualquier documento escaneado o fotografiado.

**Características:**

- Escrituras infrecuentes (por usuario).
- Lecturas puntuales (al revisar un gasto o mantenimiento).
- Almacenamiento persistente de larga duración.

---

## 6. Datos Transaccionales

### 6.1 Dominio de Operación

| Entidad | Descripción | Relaciones clave |
|---------|-------------|------------------|
| **Vehículo** | Placa, modelo, año, estado operativo, odómetro actual. | Cond → Conductor, Tel → Telemetría |
| **Conductor** | Nombre, licencia, estado, asignación actual. | Cond → Vehículo |
| **Viaje** | Origen, destino, fechas, estado, vehículo, conductor, kilometraje. | Viaje → Vehículo, Viaje → Conductor |
| **Estado Operativo** | Disponible, En Ruta, En Mantenimiento, Fuera de Servicio. | Estado → Vehículo |

### 6.2 Dominio de Finanzas

| Entidad | Descripción | Relaciones clave |
|---------|-------------|------------------|
| **Ingreso** | Valor del flete, moneda, estado de pago. | Ingreso → Viaje |
| **Gasto Variable** | Combustible, peajes, viáticos, parqueaderos. Gastos registrados por viaje. | Gasto → Viaje, Gasto → Conductor |
| **Gasto Fijo** | Seguros, impuestos, depreciación. Imputados proporcionalmente. | GastoFijo → Vehículo |
| **Imputación** | Asociación de gastos fijos a viajes según regla de distribución. | Imputación → Viaje, Imputación → GastoFijo |
| **Rentabilidad** | Cálculo de margen neto por viaje. Resultado de ingresos - gastos variables - imputaciones. | Rentabilidad → Viaje |

### 6.3 Dominio de Mantenimiento

| Entidad | Descripción | Relaciones clave |
|---------|-------------|------------------|
| **Plan Preventivo** | Frecuencia en km, componentes, alertas. | Plan → Vehículo |
| **Orden de Trabajo (OT)** | Diagnóstico, repuestos, intervenciones, costos. | OT → Vehículo, OT → Plan |
| **Historial de Servicio** | Registro de todas las intervenciones realizadas. | Historial → Vehículo |

### 6.4 Dominio de Identidad

| Entidad | Descripción | Relaciones clave |
|---------|-------------|------------------|
| **Usuario** | Credenciales, nombre, email, estado. | Usuario → Rol |
| **Rol** | Permisos asignados (RBAC). | Rol → Permiso |
| **Permiso** | Acciones permitidas sobre funcionalidades y datos. | Permiso → Recurso |

### 6.5 Dominio de Auditoría

| Entidad | Descripción | Relaciones clave |
|---------|-------------|------------------|
| **Log de Auditoría** | Timestamp, usuario, acción, entidad, valores anterior/posterior. | Log → Usuario |
| **Evento de Sistema** | Errores, alertas, reconexiones, inconsistencias. | Evento → Entidad |

---

## 7. Datos de Telemetría

### 7.1 Posiciones

| Campo | Descripción | Frecuencia |
|-------|-------------|------------|
| `timestamp` | Fecha/hora de adquisición en origen (`t_dispositivo`) | Cada mensaje |
| `received_at` | Fecha/hora de recepción en el servidor (`t_recepcion`) — base de KPI-05 (latencia de telemetría) | Cada mensaje |
| `vehicle_id` | Vehículo asociado | Cada mensaje |
| `latitude` | Latitud decimal | Cada mensaje |
| `longitude` | Longitud decimal | Cada mensaje |
| `speed` | Velocidad instantánea | Cada mensaje |
| `heading` | Rumbo en grados | Cada mensaje |
| `accuracy` | Precisión del fix GPS (m) — relevante con fuente móvil (R-017) | Cada mensaje (si la fuente la provee) |
| `ignition` | Estado de encendido (no disponible con `MOBILE_GPS` — ADR-011) | Si la fuente lo provee |

> Solo se persisten posiciones `VALIDA` (RN-040, RN-059); las `INVALIDA` o
> `FILTRADA` no contribuyen a distancia ni kilometraje (RN-060/061).

### 7.2 Mensajes Originales

| Campo | Descripción | Propósito |
|-------|-------------|-----------|
| `device_id` | Dispositivo de telemetría (MVP: smartphone — ADR-011) | Trazabilidad |
| `raw_payload` | Mensaje completo original | Auditoría y debugging |
| `received_at` | Timestamp de recepción | Detección de latencia (KPI-05) |
| `processing_status` | Estado de procesamiento | Monitoreo de calidad |

### 7.3 Eventos

| Campo | Descripción | Propósito |
|-------|-------------|-----------|
| `event_type` | Tipo de evento (encendido, alarma, geocerca, silencio, hueco, etc.) | Clasificación |
| `event_data` | Datos adicionales del evento | Contexto |
| `vehicle_id` | Vehículo asociado | Correlación |

> Con la fuente móvil (ADR-011) los eventos de **silencio** y **hueco de
> telemetría** (RF-101, KPI-08) son de primera importancia.

### 7.4 Kilometraje

| Campo | Descripción | Propósito |
|-------|-------------|-----------|
| `date` | Fecha del cálculo | Agrupación diaria |
| `vehicle_id` | Vehículo | Asociación |
| `odometer_source` | Fuente del dato (GPS, dispositivo, manual) | Conciliación (DA-001) |
| `daily_km` | Kilometraje del día | Reportes |
| `accumulated_km` | Kilometraje acumulado | Mantenimiento |

---

## 8. Archivos

### 8.1 Tipos de Archivos

| Tipo | Contenido | Dominio | Retención |
|------|-----------|---------|-----------|
| **Fotografías de gastos** | Vales, comprobantes, facturas | Finanzas | Según política financiera |
| **Documentos de mantenimiento** | OTs, listas de repuestos, fotos de intervenciones | Mantenimiento | Vida útil del vehículo |
| **Evidencias de estado** | Fotos del vehículo en entrega/recepción | Operación | Según política operativa |

### 8.2 Organización

Los archivos se organizan conceptualmente por:

```text
/{dominio}/{entidad_id}/{tipo}/{fecha}/{archivo}
```

Ejemplo ilustrativo:

```text
/finanzas/viaje-123/gastos/2026-08-15/vale-combustible.jpg
/mantenimiento/ot-456/evidencia/2026-08-20/foto-reparacion.jpg
```

---

## 9. Ownership de Datos

Cada Bounded Context es el dueño exclusivo de sus datos internos. La siguiente tabla define el ownership:

| Bounded Context | Datos de su propiedad | Contenedor principal |
|-----------------|----------------------|---------------------|
| **Operación Logística** | Vehículos, conductores, viajes, estados operativos, disponibilidad | Domain Service Operación |
| **Finanzas** | Ingresos, gastos variables, gastos fijos, imputaciones, rentabilidad | Domain Service Finanzas |
| **Telemetría** | Posiciones, mensajes originales, eventos, kilometraje calculado | Telemetry Processor + Almacén de Telemetría |
| **Mantenimiento** | Planes preventivos, OTs, historial de servicio | Domain Service Mantenimiento |
| **Identidad y Acceso** | Usuarios, roles, permisos, sesiones | Application Services |
| **Auditoría y Configuración** | Logs de auditoría, eventos de sistema, configuración, catálogos | Application Services |

### 9.1 Datos Compartidos

Algunos datos son relevantes para múltiples dominios. En estos casos:

| Dato | Dueño | Consumidores | Mecanismo de compartición |
|------|-------|--------------|--------------------------|
| **Kilometraje** | Telemetría (cálculo GPS_CALCULADO) / Operación (fuente oficial: ADR-001 aprobada, híbrida jerárquica) | Finanzas, Mantenimiento | API interna o evento de dominio |
| **Estado del vehículo** | Operación | Mantenimiento, Telemetría | API interna o evento de dominio |
| **Información del viaje** | Operación | Finanzas | API interna o evento de dominio |
| **Información del conductor** | Operación | Finanzas, Telemetría | API interna o evento de dominio |

---

## 10. Reglas de Acceso

### 10.1 Separación de Dominios (PA-05)

Un dominio **no consulta directamente las tablas internas de otro dominio**. Toda comunicación entre dominios se realiza mediante:

- **APIs internas:** Para consultas síncronas de datos que otro dominio necesita.
- **Eventos de dominio:** Para notificaciones asíncronas de cambios de estado.
- **Contratos de datos:** Definiciones explícitas de la información intercambiada.

### 10.2 Ejemplos de Acceso

| Dominio origen | Dominio destino | Dato necesario | Mecanismo |
|----------------|-----------------|----------------|-----------|
| Finanzas | Operación | Información del viaje | API interna |
| Mantenimiento | Operación | Estado del vehículo | Evento de dominio |
| Mantenimiento | Telemetría | Kilometraje actual | API interna |
| Telemetría | Operación | Vehículo registrado | API interna |
| Auditoría | Todos | Logs de cambios | Evento de auditoría |

### 10.3 Prohibiciones

- Finanzas **no** consulta la tabla de posiciones del Almacén de Telemetría.
- Telemetría **no** consulta la tabla de imputaciones financieras.
- Mantenimiento **no** modifica directamente la tabla de viajes.
- Ningún dominio **no** ejecuta SQL directo sobre tablas de otro dominio.

---

## 11. Retención de Datos

### 11.1 Política de Retención

> **Decisión pendiente (DA-007):** La política de retención exacta no está definida. Los periodos indicados son referenciales y deben confirmarse al resolverse DA-007.

| Tipo de dato | Retención mínima esperada | Acción al vencimiento |
|--------------|--------------------------|----------------------|
| Posiciones de telemetría | Por definir (DA-007) | Archivar o purgar |
| Mensajes originales | Por definir (DA-007) | Archivar o purgar |
| Eventos de telemetría | Por definir (DA-007) | Archivar o purgar |
| Datos transaccionales | Persistencia indefinida | Ninguna (preservar) |
| Logs de auditoría | Persistencia indefinida | Ninguna (preservar) |
| Archivos (fotos, documentos) | Según dominio | Archivar o eliminar |

### 11.2 Consideraciones

- Los datos financieros y de auditoría **no** se purgan.
- Los datos de telemetría de alta frecuencia son candidatos a purga o archivado por volumen.
- La retención debe cumplir con requisitos legales y de negocio cuando se definan.

---

## 12. Backup y Recuperación

### 12.1 Objetivos

> **Decisión pendiente:** Los valores de RTO (Recovery Time Objective) y RPO (Recovery Point Objective) no están definidos. Deben cerrarse antes del diseño de despliegue definitivo.

| Almacén | RTO esperado | RPO esperado | Notas |
|---------|--------------|--------------|-------|
| OLTP | Por definir | Por definir | Crítico para operación |
| Almacén de Telemetría | Por definir | Por definir | Menos crítico que OLTP |
| Almacenamiento de Archivos | Por definir | Por definir | Depende de tipo de archivo |

### 12.2 Estrategia Conceptual

- **OLTP:** Backup regular con puntitos de recuperación. Alta prioridad de recuperación.
- **Almacén de Telemetría:** Backup periódico. Prioridad media. Los datos de posiciones recientes son más valiosos que los antiguos.
- **Almacenamiento de Archivos:** Backup redundante. Los archivos de evidencia financiera tienen alta prioridad.

---

## 13. Auditoría y Trazabilidad

### 13.1 Operaciones Auditables

Toda operación relevante debe quedar registrada:

| Categoría | Operaciones auditables |
|-----------|----------------------|
| **Datos financieros** | Creación, modificación, eliminación de ingresos, gastos, imputaciones. Cambios de estado de pago. |
| **Datos operativos** | Cambios de estado de vehículo, creación/modificación de viajes, asignación de conductores. |
| **Configuración** | Cambios de parámetros del sistema, creación/modificación de planes de mantenimiento. |
| **Acceso** | Inicio de sesión, cierre de sesión, intentos fallidos, cambios de contraseña. |
| **Telemetría** | Mensajes rechazados, discrepancias detectadas, reconexiones de dispositivos. |

### 13.2 Formato de Auditoría

Cada registro de auditoría contiene conceptualmente:

| Campo | Descripción |
|-------|-------------|
| `timestamp` | Fecha/hora de la operación |
| `user_id` | Usuario que realizó la operación (o "system" para operaciones automáticas) |
| `action` | Acción realizada (CREATE, UPDATE, DELETE, LOGIN, etc.) |
| `entity_type` | Tipo de entidad afectada |
| `entity_id` | Identificador de la entidad afectada |
| `previous_value` | Valor anterior (para UPDATE) |
| `new_value` | Valor nuevo (para UPDATE) |
| `ip_address` | Dirección IP de origen (cuando aplique) |

### 13.3 Reconstrucción de Historial

Gracias al registro de auditoría, cualquier cambio relevante puede reconstruirse:

- **Cambios financieros:** Se puede reconstruir el estado de un viaje en cualquier punto del tiempo.
- **Cambios operativos:** Se puede rastrear la secuencia de estados de un vehículo.
- **Correcciones post-cierre:** Se registran con motivo y campos modificados en `reaperturas_autorizadas`, disparan recálculo de indicadores y son auditadas (DA-009 resuelta por ADR-010).

---

## 14. Diagramas

### 14.1 Arquitectura de Almacenamiento

```mermaid
graph TB
    subgraph Fuentes
        WebApp["Web Application"]
        GPS["Dispositivos GPS"]
        Users["Usuarios"]
    end

    subgraph Procesamiento
        API["API Gateway / BFF"]
        DomainServices["Domain Services"]
        TelProcessor["Telemetry Processor"]
    end

    subgraph Almacenamiento
        OLTP["OLTP<br/>(Datos transaccionales)"]
        TSDB["Almacén de Telemetría<br/>(Posiciones, eventos)"]
        FS["Object Storage<br/>(Archivos)"]
    end

    WebApp --> API
    GPS --> TelProcessor

    API --> DomainServices
    DomainServices --> OLTP
    DomainServices --> FS

    TelProcessor --> TSDB
    TelProcessor --> OLTP
```

### 14.2 Ownership de Datos

```mermaid
graph TB
    subgraph "Bounded Contexts"
        Op["Operación Logística"]
        Fin["Finanzas"]
        Tel["Telemetría"]
        Mant["Mantenimiento"]
        Id["Identidad y Acceso"]
        Audit["Auditoría"]
    end

    subgraph "Almacenamiento"
        OLTP["OLTP"]
        TSDB["Almacén de Telemetría"]
        FS["Object Storage"]
    end

    Op -->|"Vehículos, conductores, viajes"| OLTP
    Fin -->|"Ingresos, gastos, imputaciones"| OLTP
    Mant -->|"Planes, OTs, historial"| OLTP
    Id -->|"Usuarios, roles, permisos"| OLTP
    Audit -->|"Logs de auditoría"| OLTP

    Tel -->|"Posiciones, eventos"| TSDB
    Tel -->|"Kilometraje"| OLTP

    Op -->|"Evidencias de estado"| FS
    Fin -->|"Fotografías de gastos"| FS
    Mant -->|"Documentos de mantenimiento"| FS
```

### 14.3 Flujo de Datos

```mermaid
flowchart LR
    subgraph Entrada
        GPS["GPS/GPRS"]
        Web["Web App"]
        Mobile["PWA Conductor"]
    end

    subgraph Procesamiento
        TelIn["Telemetry Ingress"]
        TelProc["Telemetry Processor"]
        API["API Gateway"]
        Domain["Domain Services"]
    end

    subgraph Almacenamiento
        TSDB["Almacén Telemetría"]
        OLTP["OLTP"]
        FS["Object Storage"]
    end

    subgraph Salida
        Map["Visualización Mapa"]
        Report["Reportes"]
        Alert["Alertas"]
    end

    GPS --> TelIn --> TelProc
    Web --> API --> Domain
    Mobile --> API

    TelProc --> TSDB
    TelProc --> OLTP
    Domain --> OLTP
    Domain --> FS

    TSDB --> Map
    OLTP --> Report
    Domain --> Alert
```

---

## 15. Decisiones Pendientes Relacionadas

| ID | Decisión | Impacto en Arquitectura de Datos |
|----|----------|----------------------------------|
| **DA-001** | Fuente oficial de kilometraje | Define qué dominio es dueño del kilometraje y cómo se almacena. |
| **DA-002** | Regla de conciliación de kilometraje | Define cómo se almacenan las discrepancias entre fuentes. |
| **DA-003** | Método de imputación de gastos fijos | Afecta el modelo de datos del dominio de Finanzas. |
| **DA-005** | Capacidad inicial | Define el volumen de datos a soportar y las estrategias de particionamiento. |
| **DA-007** | Política de retención de datos | Define cuánto tiempo se conservan los datos de telemetría. |
| **DA-008** | Condiciones de cierre financiero | Resuelta por ADR-010 (inmutabilidad de registros post-cierre con reapertura autorizada). |
| **DA-009** | Correcciones financieras post-cierre | Resuelta por ADR-010 (correcciones trazadas en `reaperturas_autorizadas` sin comprometer auditoría). |
| **DA-010** | Monolito modular vs. microservicios | Afecta si todos los dominios comparten una base de datos o tienen bases separadas. |
| **DA-011** | Tecnología de almacenamiento de telemetría | Superada por ADR-003 (**revisada 2026-08-28: PostgreSQL + TimescaleDB hypertables**). |

---

## 16. Inconsistencias o Decisiones que Requieren Revisión

> **Nota:** No se identificaron inconsistencias críticas entre la arquitectura de datos y los documentos fuente disponibles. Sin embargo, se destacan las siguientes observaciones:

1. **Kilometraje como dato compartido:** El kilometraje es producido por Telemetría pero consumido por Operación, Finanzas y Mantenimiento. Hasta que se resuelva DA-001, la fuente oficial no está claramente definida. La arquitectura actual soporta múltiples fuentes con conciliación conceptual.

2. **Retención de datos:** DA-007 está pendiente. La sección 11 presenta periodos referenciales. La tecnología de archivado o purga no está definida.

3. **Backup y recuperación:** Los valores de RTO/RPO no están definidos. La estrategia de backup es conceptual hasta que se resuelvan las decisiones de capacidad (DA-005) y estilo arquitectónico (DA-010).

4. **Base de datos compartida vs. separada:** Si DA-010 se resuelve como microservicios, cada dominio podría tener su propia base de datos. Actualmente se asume un OLTP compartido, pero la arquitectura no depende de esta decisión.
