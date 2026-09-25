# Arquitectura de Despliegue

**Producto:** Sistema de Control y Telemetría de Flotas (SCTF)  
**Versión:** 1.0  
**Estado:** Vista conceptual histórica — complemento operativo en `docs/07-despliegue/`
**Fecha:** Agosto 2026  
**Nivel:** Vista especializada de arquitectura

> **Actualización operativa (2026-09-24):** esta vista es conceptual e incluye modelos y decisiones de infraestructura previos al estado implementado. No representa el despliegue actual: consultar [`docs/07-despliegue/README.md`](../../07-despliegue/README.md) y [ADR-012](../05-decisiones/ADR-012-despliegue-administrado.md) para la propuesta vigente. En particular, los diagramas de hardware GPS, microservicios, cola/worker Redis-BullMQ y la sección que deja RTO/RPO indefinidos son supuestos conceptuales/históricos; el MVP recibe telemetría móvil directamente, procesa síncronamente, y propone RPO ≤ 1 h / RTO ≤ 8 h. No hay hosting de producción aprovisionado.

---

## 1. Objetivo

Este documento define la arquitectura física y de despliegue del SCTF. Presenta una arquitectura lógica de despliegue preparada para concretarse cuando se resuelvan las decisiones pendientes de infraestructura.

> **Nota histórica:** al redactarse esta vista no se definía infraestructura concreta. Las decisiones operativas actuales y sus pendientes se registran en `docs/07-despliegue/` y ADR-012; el resto de las secciones conserva contexto conceptual, no un inventario de capacidades desplegadas.

---

## 2. Alcance

Este documento cubre:

- Ambientes de despliegue (conceptualmente).
- Componentes desplegables y su relación con los contenedores C4.
- Arquitectura de red lógica.
- Separación de tráfico de telemetría.
- Escalabilidad conceptual.
- Disponibilidad y objetivos de SLA.
- Observabilidad (logs, métricas, trazas).
- Backup y recuperación (conceptual).
- Seguridad del despliegue.

**No cubre:**

- Tecnologías específicas de infraestructura (cloud provider, contenedores, orquestación).
- Configuraciones de red específicas.
- Valores definitivos de RTO/RPO.
- Decisiones de capacidad (DA-005).

---

## 3. Relación con otras vistas

| Documento | Relación |
|-----------|----------|
| `architecture-overview.md` | Define los contenedores y principios. Esta vista define cómo se despliegan. |
| `c4-containers.md` | Los contenedores se mapean a componentes desplegables aquí. |
| `data-architecture.md` | Define los almacenes de datos. Esta vista define dónde residen. |
| `security-architecture.md` | Define la seguridad. Esta vista aplica la seguridad a la infraestructura. |
| `telemetria-architecture.md` | Define el flujo de telemetría. Esta vista define la infraestructura de telemetría. |
| `integration-architecture.md` | Define las integraciones. Esta vista define la conectividad de red. |

---

## 4. Decisiones Pendientes que Afectan el Despliegue

| ID | Decisión | Impacto en Despliegue |
|----|----------|----------------------|
| **DA-005** | Capacidad inicial | Define número de servidores, capacidad de CPU/RAM, almacenamiento. |
| **DA-006** | Definición cuantitativa de "tiempo real" | Define los SLAs de latencia y la infraestructura necesaria. |
| **DA-010** | Monolito modular vs. microservicios | Define si se despliega como una unidad o como múltiples servicios. |
| **RTO/RPO** | Objetivos de recuperación | Define la estrategia de backup y alta disponibilidad. |

---

## 5. Ambientes

### 5.1 Descripción Conceptual

El SCTF opera conceptualmente en tres ambientes:

| Ambiente | Propósito | Datos |
|----------|-----------|-------|
| **Desarrollo** | Desarrollo y pruebas unitarias. | Datos de prueba sintéticos. |
| **Pruebas** | Pruebas de integración, aceptación y rendimiento. | Datos de prueba similares a producción. |
| **Producción** | Operación real del sistema. | Datos reales de usuarios y vehículos. |

### 5.2 Separación de Ambientes

```mermaid
graph TB
    subgraph "Desarrollo"
        Dev_App["Application Services"]
        Dev_DB["Base de Datos"]
    end

    subgraph "Pruebas"
        Test_App["Application Services"]
        Test_DB["Base de Datos"]
    end

    subgraph "Producción"
        Prod_App["Application Services"]
        Prod_DB["Base de Datos"]
    end

    Dev_App -.->|"Deploy"| Test_App
    Test_App -.->|"Deploy"| Prod_App
```

> **Nota:** La infraestructura concreta de cada ambiente se definirá al resolverse DA-010.

---

## 6. Componentes Desplegables

### 6.1 Mapeo Contenedor → Componente Desplegable

| Contenedor C4 | Componente Desplegable | Notas |
|---------------|----------------------|-------|
| **Web Application** | Web Application | Frontend estático servido por CDN o servidor web. |
| **API Gateway / BFF** | API Gateway / BFF | Punto de entrada único para el frontend. |
| **Application Services** | Application Services | Auth, usuarios, configuración, auditoría. |
| **Domain Service – Operación** | Domain Service Operación | Vehículos, conductores, viajes, estados. |
| **Domain Service – Finanzas** | Domain Service Finanzas | Ingresos, gastos, imputaciones, rentabilidad. |
| **Domain Service – Mantenimiento** | Domain Service Mantenimiento | Planes preventivos, OTs, historial. |
| **Telemetry Ingress** | Telemetry Ingress | Recepción de tramas, adaptadores, validación. |
| **Telemetry Processor** | Telemetry Processor | Normalización, deduplicación, procesamiento. |
| **OLTP** | Base de Datos Relacional | Datos transaccionales. |
| **Almacén de Telemetría** | Almacén de Telemetría | Posiciones, eventos, histórico. |
| **Almacenamiento de Archivos** | Object Storage | Evidencias fotográficas, documentos. |

### 6.2 Diagrama de Despliegue Lógico

```mermaid
graph TB
    subgraph "Frontend"
        WebApp["Web Application<br/>(React/Angular + PWA)"]
    end

    subgraph "Capa de API"
        API["API Gateway / BFF"]
    end

    subgraph "Servicios de Aplicación"
        AppSvc["Application Services"]
        DomainOp["Domain Service Operación"]
        DomainFin["Domain Service Finanzas"]
        DomainMaint["Domain Service Mantenimiento"]
    end

    subgraph "Servicios de Telemetría"
        TelIn["Telemetry Ingress"]
        TelProc["Telemetry Processor"]
    end

    subgraph "Persistencia"
        OLTP["OLTP<br/>(Relational Database)"]
        TSDB["Almacén de Telemetría"]
        FS["Object Storage"]
    end

    subgraph "Externos"
        GPS["Dispositivos GPS/GPRS"]
        Maps["Proveedor de Mapas"]
        Notify["Servicio de Notificaciones"]
    end

    WebApp --> API
    API --> AppSvc
    API --> DomainOp
    API --> DomainFin
    API --> DomainMaint

    GPS --> TelIn
    TelIn --> TelProc
    TelProc --> TSDB
    TelProc --> OLTP
    TelProc --> DomainOp

    DomainOp --> OLTP
    DomainFin --> OLTP
    DomainMaint --> OLTP
    AppSvc --> OLTP

    DomainOp --> FS
    DomainMaint --> FS

    DomainOp --> Maps
    DomainMaint --> Notify
    AppSvc --> Notify
```

---

## 7. Red

### 7.1 Arquitectura de Red Lógica

```mermaid
graph TB
    subgraph "Internet"
        Users["Usuarios<br/>(Web/PWA)"]
        GPS["Dispositivos GPS/GPRS"]
    end

    subgraph "Zona DMZ / Frontend"
        LB["Load Balancer"]
        WebApp["Web Application"]
        API["API Gateway / BFF"]
    end

    subgraph "Zona de Servicios"
        AppSvc["Application Services"]
        DomainOp["Domain Service Operación"]
        DomainFin["Domain Service Finanzas"]
        DomainMaint["Domain Service Mantenimiento"]
        TelIn["Telemetry Ingress"]
        TelProc["Telemetry Processor"]
    end

    subgraph "Zona de Persistencia"
        OLTP["OLTP"]
        TSDB["Almacén de Telemetría"]
        FS["Object Storage"]
    end

    Users -->|"HTTPS"| LB
    GPS -->|"TCP/HTTP/MQTT"| TelIn

    LB --> WebApp
    LB --> API

    API --> AppSvc
    API --> DomainOp
    API --> DomainFin
    API --> DomainMaint

    TelIn --> TelProc
    TelProc --> TSDB
    TelProc --> OLTP

    DomainOp --> OLTP
    DomainFin --> OLTP
    DomainMaint --> OLTP
    DomainOp --> FS
```

### 7.2 Separación de Tráfico

| Tipo de tráfico | Ruta | Puerto/Protocolo |
|-----------------|------|------------------|
| **Tráfico de usuario (Web/PWA)** | Internet → Load Balancer → API Gateway | HTTPS (443) |
| **Tráfico de telemetría (IoT)** | Internet → Telemetry Ingress | TCP/HTTP/MQTT (puerto configurable) |
| **Tráfico interno** | Entre servicios dentro de la zona de servicios | Puerto interno |
| **Tráfico de persistencia** | Servicios → Almacenamiento | Puerto interno |

### 7.3 Puntos de Entrada

- **Punto de entrada de usuario:** Load Balancer → API Gateway / Web Application.
- **Punto de entrada de telemetría:** Telemetry Ingress (ruta independiente del tráfico web).

> **Nota:** La separación del tráfico de telemetría es importante por su alta frecuencia y volumen. No debe interferir con el tráfico de usuarios.

---

## 8. Telemetría

### 8.1 Ruta de Entrada Independiente

El tráfico de telemetría IoT tiene una ruta de entrada independiente del tráfico web:

```mermaid
graph LR
    subgraph "Internet"
        GPS["Dispositivos GPS"]
        Users["Usuarios"]
    end

    subgraph "Entrada"
        TelInGW["Telemetry Ingress Gateway"]
        WebGW["Web Gateway"]
    end

    subgraph "Procesamiento"
        TelIn["Telemetry Ingress"]
        TelProc["Telemetry Processor"]
        API["API Gateway"]
    end

    GPS -->|"Alta frecuencia"| TelInGW
    Users -->|"交互 normal"| WebGW

    TelInGW --> TelIn
    WebGW --> API

    TelIn --> TelProc
```

### 8.2 Justificación

- **Volumen:** La telemetría genera miles de mensajes por minuto.
- **Protocolo:** Los dispositivos GPS pueden usar protocolos diferentes al HTTPS.
- **Disponibilidad:** La recepción de telemetría debe tener disponibilidad ≥ 99,5%.
- **Seguridad:** Los dispositivos IoT son un vector de ataque potencial.

---

## 9. Escalabilidad

### 9.1 Componentes con Mayor Necesidad de Escalamiento

| Componente | Razón | Estrategia conceptual |
|------------|-------|----------------------|
| **Telemetry Ingress** | Alto volumen de conexiones concurrentes de dispositivos. | Escalamiento horizontal. |
| **Telemetry Processor** | Procesamiento intensivo de mensajes. | Escalamiento horizontal. |
| **Almacén de Telemetría** | Alta escritura y lectura de datos de series de tiempo. | Escalamiento horizontal o particionamiento. |
| **API Gateway** | Punto de entrada único para todos los usuarios. | Escalamiento horizontal. |

### 9.2 Componentes con Menor Necesidad de Escalamiento

| Componente | Razón |
|------------|-------|
| **Application Services** | Volumen moderado de operaciones. |
| **Domain Services** | Volumen moderado de operaciones transaccionales. |
| **OLTP** | Escalamiento vertical inicialmente suficiente. |

### 9.3 Relación con Capacidad Inicial (DA-005)

La estrategia de escalamiento depende de la capacidad inicial definida en DA-005:

- **Número de vehículos:** Define el volumen de telemetría.
- **Mensajes por día:** Define la carga en Telemetry Ingress y Processor.
- **Usuarios concurrentes:** Define la carga en API Gateway y Web Application.

> **Nota:** La arquitectura está diseñada para escalar horizontalmente cuando sea necesario, pero la capacidad inicial concreta es una decisión pendiente.

---

## 10. Disponibilidad

### 10.1 Objetivos de Disponibilidad

| Componente | Objetivo V1 | Notas |
|------------|-------------|-------|
| **Sistema general** | ≥ 99,5% | Según RNF |
| **Recepción IoT** | ≥ 99,5% | Crítico — afecta monitoreo en tiempo real |
| **OLTP** | ≥ 99,5% | Crítico — datos transaccionales |
| **Almacén de Telemetría** | ≥ 99,5% | Crítico — datos de alta frecuencia |

### 10.2 Estrategia de Alta Disponibilidad

> **Nota:** La estrategia concreta de alta disponibilidad depende de las decisiones de infraestructura (DA-010) y los objetivos de RTO/RPO.

Conceptualmente:

| Componente | Estrategia |
|------------|------------|
| **Load Balancer** | Redundancia activa-activa. |
| **API Gateway** | Múltiples instancias detrás del Load Balancer. |
| **Servicios** | Múltiples instancias con balanceo de carga. |
| **OLTP** | Réplica de lectura, backup regular. |
| **Almacén de Telemetría** | Replicación según la tecnología elegida. |
| **Object Storage** | Replicación inherente del servicio. |

---

## 11. Observabilidad

### 11.1 Pilares de Observabilidad

| Pilar | Descripción | Ejemplo |
|-------|-------------|---------|
| **Logs** | Registros estructurados de eventos y errores. | Log de acceso, log de procesamiento de telemetría. |
| **Métricas** | Numéricos medidos en el tiempo. | Mensajes/segundo, latencia de respuesta, tasa de errores. |
| **Trazas** | Seguimiento de una solicitud a través de múltiples servicios. | Traza de una solicitud de API desde el Gateway hasta la respuesta. |

### 11.2 Monitoreo de Salud

| Componente | Métrica de salud |
|------------|------------------|
| **Servicios** | Tiempo de respuesta, tasa de errores, uso de CPU/memoria. |
| **Base de datos** | Conexiones activas, tiempo de consulta, espacio en disco. |
| **Telemetry Ingress** | Mensajes recibidos/segundo, dispositivos conectados. |
| **Telemetry Processor** | Mensajes procesados/segundo, cola de mensajes pendientes. |

### 11.3 Monitoreo de Telemetría

| Métrica | Descripción |
|---------|-------------|
| **Mensajes recibidos** | Total de mensajes recibidos por minuto/hora/día. |
| **Mensajes procesados** | Total de mensajes procesados exitosamente. |
| **Mensajes rechazados** | Mensajes que fallaron la validación. |
| **Dispositivos activos** | Número de dispositivos transmitiendo activamente. |
| **Latencia de procesamiento** | Tiempo desde recepción hasta disponibilidad del dato. |

### 11.4 Alertas Operativas

| Condición | Acción |
|-----------|--------|
| **Tasa de errores > umbral** | Notificar al equipo de operaciones. |
| **Latencia de procesamiento > umbral** | Notificar y escalar si es necesario. |
| **Dispositivos sin transmisión** | Alertar sobre posibles fallas de dispositivos. |
| **Espacio en disco bajo** | Notificar para gestión de capacidad. |
| **Servicio caído** | Notificar inmediatamente. |

---

## 12. Backup y Recuperación

### 12.1 Objetivos

> **Decisión pendiente:** Los valores de RTO y RPO no están definidos. Deben cerrarse antes del diseño de despliegue definitivo.

| Almacén | RTO esperado | RPO esperado | Prioridad |
|---------|--------------|--------------|-----------|
| **OLTP** | Por definir | Por definir | Crítico |
| **Almacén de Telemetría** | Por definir | Por definir | Alto |
| **Object Storage** | Por definir | Por definir | Medio-Alto |

### 12.2 Estrategia Conceptual de Backup

| Almacén | Estrategia |
|---------|------------|
| **OLTP** | Backup completo diario + incrementales frecuentes + punto de recuperación. |
| **Almacén de Telemetría** | Backup periódico. Prioridad en datos recientes. |
| **Object Storage** | Replicación inherente + backup periódico de evidencias críticas. |

### 12.3 Recuperación

- **OLTP:** Restauración desde backup con pérdida mínima de datos (RPO).
- **Almacén de Telemetría:** Restauración parcial si es necesario (datos recientes prioritarios).
- **Object Storage:** Recuperación desde réplicas o backup.

---

## 13. Seguridad del Despliegue

### 13.1 Secretos

| Medida | Descripción |
|--------|-------------|
| **Gestión de secretos** | Los secretos (credenciales de BD, APIs, servicios) se almacenan en un gestor de secretos. |
| **Sin secretos en código** | Los secretos nunca se almacenan en código fuente o configuración versionada. |
| **Rotación** | Los secretos se rotan periódicamente. |

### 13.2 Redes

| Medida | Descripción |
|--------|-------------|
| **Firewall** | Solo se abren los puertos necesarios. |
| **Red privada** | Los servicios internos se comunican por red privada. |
| **CIFrado en tránsito** | Toda comunicación externa es por HTTPS. |

### 13.3 Acceso Administrativo

| Medida | Descripción |
|--------|-------------|
| **Mínimo privilegio** | Los administradores solo acceden a los recursos necesarios. |
| **Autenticación fuerte** | Acceso administrativo requiere autenticación multifactor. |
| **Registro** | Toda acción administrativa queda registrada. |

### 13.4 Separación de Ambientes

| Medida | Descripción |
|--------|-------------|
| **Aislamiento** | Cada ambiente tiene su propia infraestructura. |
| **Sin datos reales** | Los ambientes de desarrollo/pruebas no contienen datos de producción. |
| **Promoción controlada** | Los cambios se promueven mediante pipeline de despliegue. |

---

## 14. Diagramas

### 14.1 Diagrama de Despliegue de Producción

```mermaid
graph TB
    subgraph "Internet"
        Users["Usuarios<br/>(Web/PWA)"]
        GPS["Dispositivos<br/>GPS/GPRS"]
    end

    subgraph "Zona DMZ"
        CDN["CDN<br/>(Web Application)"]
        LB["Load Balancer"]
    end

    subgraph "Zona de Aplicación"
        API["API Gateway / BFF"]
        AppSvc["Application Services"]
        DomainOp["Domain Service Operación"]
        DomainFin["Domain Service Finanzas"]
        DomainMaint["Domain Service Mantenimiento"]
        TelIn["Telemetry Ingress"]
        TelProc["Telemetry Processor"]
    end

    subgraph "Zona de Datos"
        OLTP["OLTP<br/>(Relational Database)"]
        TSDB["Almacén de<br/>Telemetría"]
        FS["Object Storage"]
    end

    subgraph "Externos"
        Maps["Proveedor de Mapas"]
        Notify["Servicio de<br/>Notificaciones"]
    end

    Users --> CDN
    Users --> LB
    GPS --> TelIn

    CDN --> WebApp["Web Application"]
    LB --> API

    API --> AppSvc
    API --> DomainOp
    API --> DomainFin
    API --> DomainMaint

    TelIn --> TelProc
    TelProc --> TSDB
    TelProc --> OLTP
    TelProc --> DomainOp

    DomainOp --> OLTP
    DomainFin --> OLTP
    DomainMaint --> OLTP
    AppSvc --> OLTP

    DomainOp --> FS
    DomainMaint --> FS

    DomainOp --> Maps
    DomainMaint --> Notify
    AppSvc --> Notify
```

### 14.2 Diagrama de Red Lógica

```mermaid
graph TB
    subgraph "Externo"
        Internet["Internet"]
    end

    subgraph "DMZ"
        LB["Load Balancer"]
        WAF["WAF / Firewall"]
    end

    subgraph "Servicios"
        API["API Gateway"]
        Services["Domain Services"]
        TelIn["Telemetry Ingress"]
    end

    subgraph "Datos"
        DB["Database"]
        Cache["Cache"]
    end

    Internet --> WAF
    WAF --> LB
    LB --> API
    LB --> TelIn
    API --> Services
    Services --> DB
    Services --> Cache
```

---

## 15. Decisiones Pendientes Relacionadas

| ID | Decisión | Impacto en Despliegue |
|----|----------|----------------------|
| **DA-005** | Capacidad inicial | Define el número de instancias, capacidad de hardware y almacenamiento. |
| **DA-006** | Definición cuantitativa de "tiempo real" | Define los SLAs de infraestructura y latencia de red. |
| **DA-010** | Monolito modular vs. microservicios | Define si se despliega como una unidad o como múltiples servicios independientes. |
| **RTO/RPO** | Objetivos de recuperación | Define la estrategia de backup, réplicas y alta disponibilidad. |

---

## 16. Consideraciones de Evolución

La arquitectura de despliegue está diseñada para evolucionar conforme a **PA-07 (Evolucionabilidad)**:

- **Escalamiento horizontal:** Los componentes críticos (Telemetry Ingress, Processor, API) pueden escalar agregando instancias.
- **App móvil nativa:** Consume las mismas APIs, sin cambios en infraestructura.
- **Nuevos sensores:** Se integran a través del mismo pipeline de telemetría.
- **Optimización de rutas:** Se despliega como servicio adicional sin afectar el núcleo.
- **Migración a microservicios:** La arquitectura lógica permite migrar de monolito modular a microservicios sin reescribir el sistema.

---

## 17. Inconsistencias o Decisiones que Requieren Revisión

> **Nota:** No se identificaron inconsistencias críticas entre la arquitectura de despliegue y los documentos fuente disponibles. Sin embargo, se destacan las siguientes observaciones:

1. **Estilo arquitectónico (DA-010):** La arquitectura de despliegue presenta una visión lógica que puede aplicarse tanto a monolito modular como a microservicios. La decisión final determinará la configuración física.

2. **Capacidad inicial (DA-005):** Sin este valor, no es posible dimensionar la infraestructura. La arquitectura está preparada para escalar horizontalmente, pero el punto de partida es indeterminado.

3. **RTO/RPO:** Sin estos valores, la estrategia de backup y alta disponibilidad es conceptual. Deben definirse antes del despliegue de producción.

4. **Cloud Provider:** No se ha seleccionado un proveedor de nube. La arquitectura es independiente del proveedor, pero la selección afectará detalles de implementación (nombres de servicios, configuraciones específicas).
