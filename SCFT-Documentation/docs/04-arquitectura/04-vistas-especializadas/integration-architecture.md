# Arquitectura de Integración

**Producto:** Sistema de Control y Telemetría de Flotas (SCTF)  
**Versión:** 1.0  
**Estado:** Finalizado (v2.0)  
**Fecha:** Agosto 2026  
**Nivel:** Vista especializada de arquitectura

---

## 1. Objetivo

Este documento define todas las integraciones del SCTF con sistemas externos, incluyendo dispositivos de telemetría (MVP: smartphone — ADR-011), proveedores de mapas y servicios de notificaciones. También documenta los contratos de integración, el manejo de fallos y las integraciones futuras previstas.

El SCTF opera en un ecosistema que incluye:

- **Dispositivos IoT:** dispositivos de telemetría que transmiten posiciones (MVP: smartphone — ADR-011).
- **Servicios externos:** Mapas, geocodificación, notificaciones.
- **Futuros componentes:** Sensores avanzados, app móvil, optimización de rutas.

---

## 2. Alcance

Este documento cubre:

- Integraciones actuales: telemetría móvil (smartphone), proveedor de mapas, servicio de notificaciones.
- Contratos de integración conceptuales.
- Integraciones futuras previstas.
- Manejo de fallos y tolerancia.

**No cubre:**

- Detalle de protocolos de fabricantes GPS específicos (eso se maneja en la Anti-Corruption Layer).
- Decisiones de infraestructura de red (DA-010).

---

## 3. Relación con otras vistas

| Documento | Relación |
|-----------|----------|
| `architecture-overview.md` | Define PA-01 (Desacoplamiento del fabricante) y los sistemas externos. Esta vista detalla las integraciones. |
| `telemetria-architecture.md` | Define el flujo de telemetría. Esta vista documenta la integración con dispositivos GPS. |
| `security-architecture.md` | Define la seguridad de comunicaciones y dispositivos. |
| `deployment-architecture.md` | Define la infraestructura donde se ejecutan las integraciones. |

---

## 4. Integraciones Actuales

### 4.1 Dispositivos de Telemetría (MVP: smartphone — ADR-011)

#### 4.1.1 Descripción

Los dispositivos de telemetría son fuentes de datos externas que transmiten tramas de telemetría al SCTF. Cada dispositivo está asociado a un vehículo y transmite periódicamente:

- Posición (latitud, longitud).
- Velocidad y rumbo.
- Eventos (según capacidad del dispositivo).

> **MVP (ADR-011 — arquitectura aprobada tras VT-TELE-001):** el dispositivo es
> el **smartphone del conductor** (`tipo_fuente = MOBILE_GPS`), con GPS/GNSS y la
> app propietaria **React Native + TypeScript integrando Traccar Client SDK**
> (DA-012 resuelta), que transmite automáticamente en segundo plano cada **30 s**
> (DA-004 resuelta) por HTTPS al contrato canónico propio (ADR-005). No se
> despliega Traccar Server. El SCTF no depende de Traccar: el SDK corre dentro
> de la app propia.
>
> Con esta fuente **no están disponibles**: odómetro reportado, estado de
> encendido, CAN Bus ni sensores mecánicos (fuera de alcance del MVP). GPS
> dedicado (`DEDICATED_GPS`) queda como evolución futura.

#### 4.1.2 Flujo de Integración

```mermaid
graph LR
    subgraph Dispositivos IoT
        MOV["Smartphone (MOBILE_GPS)<br/>HTTPS JSON — MVP"]
        GPS_A["Fabricante A<br/>(futuro)"]
        GPS_B["Fabricante B<br/>(futuro)"]
    end

    subgraph SCTF
        Ingress["Telemetry Ingress"]
        ACL["Anti-Corruption Layer"]
        Processor["Telemetry Processor"]
    end

    subgraph Persistencia
        TSDB["Almacén de Telemetría"]
        OLTP["OLTP"]
    end

    MOV -->|"HTTPS JSON (ADR-005)"| Ingress
    GPS_A -->|"Protocolo A"| Ingress
    GPS_B -->|"Protocolo B"| Ingress

    Ingress --> ACL
    ACL --> Processor
    Processor --> TSDB
    Processor --> OLTP
```

#### 4.1.3 Independencia del Fabricante (PA-01)

La integración con dispositivos GPS cumple estrictamente con PA-01:

- **Adaptadores por fabricante:** Cada fabricante tiene un adaptador que implementa su protocolo.
- **Anti-Corruption Layer:** Aísla el protocolo del fabricante del dominio interno.
- **Modelo normalizado:** Todos los mensajes se convierten a un modelo interno común.
- **Sin dependencia de negocio:** La lógica de negocio nunca accede al protocolo del fabricante.

#### 4.1.4 Contrato de Integración (Conceptual)

| Elemento | Descripción |
|----------|-------------|
| **Entrada** | Trama de telemetría en formato del fabricante |
| **Salida** | Mensaje normalizado (modelo interno SCTF) |
| **Error** | Mensaje rechazado con código de error y razón |
| **Validación** | Dispositivo registrado, campos mínimos, tipos de datos |
| **Versionamiento** | Los adaptadores se versionan por fabricante |

---

### 4.2 Proveedor de Mapas y Geocodificación

#### 4.2.1 Descripción

El SCTF se integra con un proveedor externo de servicios de mapas para:

- **Renderizado de mapas:** Visualización de ubicación de vehículos en mapa.
- **Geocodificación:** Conversión de coordenadas a direcciones legibles.
- **Capas de mapa:** Visualización de rutas, geocercas, puntos de interés.
- **Consultas de rutas:** Cálculo de distancia y tiempo entre puntos.

#### 4.2.2 Flujo de Integración

```mermaid
graph LR
    subgraph SCTF
        WebApp["Web Application"]
        DomainOp["Domain Service Operación"]
    end

    subgraph Externo
        Maps["Proveedor de Mapas<br/>(Mapbox/Leaflet)"]
    end

    WebApp -->|"Solicitud de mapa"| Maps
    DomainOp -->|"Consulta de ruta/geocodificación"| Maps
    Maps -->|"Respuesta (tiles, datos)"| WebApp
    Maps -->|"Respuesta (distancia, dirección)"| DomainOp
```

#### 4.2.3 Contrato de Integración (Conceptual)

| Elemento | Descripción |
|----------|-------------|
| **Entrada** | Coordenadas, consultas de ruta, solicitudes de geocodificación |
| **Salida** | Tiles de mapa, datos de ruta, direcciones legibles |
| **Error** | Coordenadas inválidas, servicio no disponible |
| **Disponibilidad** | Dependiente del proveedor externo |
| **Rate limiting** | Sujeto a los límites del plan contratado |

#### 4.2.4 Nota Importante

El proveedor de mapas **no** es el motor de optimización de rutas. La optimización de rutas está fuera de alcance de V1 y se integrará en versiones futuras como un sistema externo separado.

---

### 4.3 Servicio de Notificaciones

#### 4.3.1 Descripción

El SCTF se integra con un servicio externo de notificaciones para enviar alertas e informativos a los usuarios a través de múltiples canales:

| Canal | Uso |
|-------|-----|
| **Push** | Notificaciones en tiempo real a la Web App/PWA. |
| **Email** | Notificaciones formales, reportes, alertas no urgentes. |
| **SMS** | Alertas críticas cuando el usuario no tiene acceso a internet. |

#### 4.3.2 Flujo de Integración

```mermaid
graph LR
    subgraph SCTF
        DomainOp["Domain Service Operación"]
        DomainMaint["Domain Service Mantenimiento"]
        AppServices["Application Services"]
    end

    subgraph Externo
        Notify["Servicio de Notificaciones"]
    end

    subgraph Destinatarios
        User["Usuarios"]
    end

    DomainOp -->|"Alertas operativas"| Notify
    DomainMaint -->|"Alertas de mantenimiento"| Notify
    AppServices -->|"Notificaciones de sistema"| Notify

    Notify -->|"Push/Email/SMS"| User
```

#### 4.3.3 Contrato de Integración (Conceptual)

| Elemento | Descripción |
|----------|-------------|
| **Entrada** | Destinatario, canal, mensaje, prioridad |
| **Salida** | Confirmación de envío, estado de entrega |
| **Error** | Destinatario no disponible, servicio no disponible |
| **Canal** | Push, Email, SMS (seleccionable por tipo de notificación) |
| **Retry** | Reintentos automáticos según la criticidad |

---

## 5. Contratos de Integración

### 5.1 Principios

Todos los contratos de integración siguen estos principios:

| Principio | Descripción |
|-----------|-------------|
| **Claridad** | Entradas, salidas y errores claramente definidos. |
| **Validación** | Los datos de entrada se validan antes de procesar. |
| **Versionamiento** | Los contratos se versionan para mantener compatibilidad. |
| **Compatibilidad** | Los cambios en contratos mantienen compatibilidad con versiones anteriores cuando sea posible. |
| **Documentación** | Cada integración tiene documentación de su contrato. |

### 5.2 Gestión de Errores

| Tipo de error | Acción |
|---------------|--------|
| **Error de validación** | Rechazar la solicitud y registrar el error. Notificar al sistema origen si es posible. |
| **Error de disponibilidad** | Reintentar según política de reintentos. Si persiste, degradar controladamente. |
| **Error de timeout** | Reintentar una vez. Si persiste, registrar y continuar sin el dato. |
| **Error inesperado** | Registrar con contexto completo. Notificar para investigación. |

---

## 6. Integraciones Futuras

### 6.1 Sensores Avanzados

Preparados para integrarse en versiones futuras:

| Sensor | Descripción | Impacto arquitectónico |
|--------|-------------|----------------------|
| **Combustible** | Nivel de tanque, consumo instantáneo. | Nuevo tipo de evento en telemetría. |
| **Temperatura** | Temperatura de carga (frigoríficos). | Nuevo tipo de evento con umbrales de alerta. |
| **Puertas** | Apertura/cierre de puertas de carga. | Nuevo tipo de evento con correlación a viajes. |
| **Peso** | Peso de carga. | Nuevo tipo de evento para optimización. |

**Impacto en arquitectura:**

- La ACL y el modelo normalizado se extienden con nuevos campos.
- Los adaptadores de telemetría se amplían sin modificar la lógica de negocio.
- Los dominios de Operación y Mantenimiento consumen los nuevos eventos.

### 6.2 Optimización de Rutas

| Elemento | Descripción |
|----------|-------------|
| **Sistema externo** | Motor de optimización de rutas (AI/ML o algoritmos). |
| **Integración** | Consulta de ruta óptima desde el dominio de Operación. |
| **Dependencias** | Requiere datos históricos de posiciones del Almacén de Telemetría. |
| **Alcance** | Fuera de V1. Se integrará como sistema externo separado. |

### 6.3 App Móvil Nativa

| Elemento | Descripción |
|----------|-------------|
| **Plataforma** | iOS y Android. |
| **Integración** | Consume las mismas APIs que la Web Application. |
| **Autenticación** | Mismo modelo de autenticación y autorización. |
| **Telemetría** | En el MVP la telemetría del smartphone ya se provee mediante el cliente de rastreo (`MOBILE_GPS`, ADR-011); una app nativa propia podría unificar rastreo + experiencia de conductor. |
| **Alcance** | Fuera de V1. La PWA del conductor cubre el caso de uso básico. |

### 6.4 Nuevos Orígenes de Telemetría (GPS dedicado y otros)

| Elemento | Descripción |
|----------|-------------|
| **Proceso** | Crear un nuevo adaptador en Telemetry Ingress. |
| **Definición** | Definir reglas de conversión en la ACL. |
| **Impacto** | Sin impacto en la lógica de negocio. |
| **Frecuencia** | Se espera que nuevos fabricantes se integren periódicamente. |
| **MVP** | El origen implementado es el smartphone (`MOBILE_GPS`, ADR-011); `DEDICATED_GPS` queda definido como extensión que alimenta el mismo pipeline. |

---

## 7. Manejo de Fallos

### 7.1 Estrategia General

El manejo de fallos en integraciones se basa en:

- **Tolerancia:** El sistema continúa operando aunque una integración falle.
- **Degradación controlada:** Se pierden funcionalidades no críticas pero se preserva el núcleo.
- **Reintentos inteligentes:** Los reintentos se limitan para no sobrecargar el sistema fallido.
- **Circuit breaker:** Cuando una integración falla repetidamente, se desactiva temporalmente.

### 7.2 Por Tipo de Integración

#### Dispositivos de Telemetría (MVP: smartphone)

| Fallo | Acción |
|-------|--------|
| **Dispositivo sin conexión** | El sistema espera la reconexión. Los mensajes pendientes se procesan al reconectar (el smartphone retransmite desde su buffer local — RNF-064). |
| **Mensaje inválido** | Se rechaza y se registra. No afecta otros mensajes. |
| **Dispositivo no registrado** | Se rechaza y se registra como evento de seguridad. |
| **Servicio de telemetría caído** | Los mensajes se pierden (el dispositivo retransmite al reconectar). |
| **Silencio prolongado (batería/GPS/app cerrada)** | Detección de silencio (RF-101) → alerta SIN_COMUNICACION + hueco registrado (KPI-08). |
| **Asociación incorrecta** | Validación auditable dispositivo-vehículo (UC-018, RN-062). |

#### Proveedor de Mapas

| Fallo | Acción |
|-------|--------|
| **Servicio no disponible** | Se muestra un mapa base genérico o se oculta el mapa temporalmente. |
| **Geocodificación fallida** | Se muestra la coordenada sin dirección legible. |
| **Timeout** | Se muestra la última ubicación conocida. |

#### Servicio de Notificaciones

| Fallo | Acción |
|-------|--------|
| **Canal no disponible** | Se intenta por un canal alternativo (Push → Email). |
| **Servicio caído** | Las notificaciones se encolan y envían cuando el servicio se recupere. |
| **Destinatario no disponible** | Se registra el intento fallido. La notificación queda pendiente. |

### 7.3 Diagrama de Manejo de Fallos

```mermaid
flowchart TD
    A["Solicitud de integración"] --> B{"¿Servicio disponible?"}
    B -->|No| C{"¿Es crítico?"}
    C -->|Sí| D["Reintentar con backoff"]
    C -->|No| E["Degradar controladamente"]
    D --> F{"¿Reintentos agotados?"}
    F -->|No| B
    F -->|Sí| G["Activar circuit breaker"]
    G --> H["Notificar para investigación"]
    E --> I["Continuar sin funcionalidad"]
    B -->|Sí| J["Ejecutar integración"]
    J --> K{"¿Exitoso?"}
    K -->|No| L["Registrar error"]
    K -->|Sí| M["Procesar respuesta"]
```

---

## 8. Diagramas

### 8.1 Diagrama General de Integraciones

```mermaid
graph TB
    subgraph SCTF
        WebApp["Web Application"]
        API["API Gateway"]
        DomainOp["Domain Service Operación"]
        DomainMaint["Domain Service Mantenimiento"]
        AppSvc["Application Services"]
        TelIn["Telemetry Ingress"]
        TelProc["Telemetry Processor"]
    end

    subgraph "Sistemas Externos"
        GPS["Dispositivo de telemetría<br/>(MVP: smartphone)"]
        Maps["Proveedor de Mapas"]
        Notify["Servicio de Notificaciones"]
        Storage["Object Storage"]
    end

    GPS -->|"Tramas de telemetría"| TelIn
    TelIn --> TelProc

    WebApp -->|"Capas de mapa"| Maps
    DomainOp -->|"Geocodificación/rutas"| Maps

    DomainOp -->|"Alertas operativas"| Notify
    DomainMaint -->|"Alertas mantenimiento"| Notify
    AppSvc -->|"Notificaciones sistema"| Notify

    DomainOp -->|"Almacenar evidencias"| Storage
    DomainMaint -->|"Almacenar documentos"| Storage
```

### 8.2 Diagrama de Integración GPS

```mermaid
sequenceDiagram
    participant GPS as Dispositivo (MVP: smartphone)
    participant Ingress as Telemetry Ingress
    participant Adapt as Adaptador
    participant ACL as ACL
    participant Proc as Processor

    loop Cada transmisión
        GPS->>Ingress: Trama de telemetría
        Ingress->>Ingress: Identificar dispositivo
        Ingress->>Adapt: Enviar a adaptador
        Adapt->>Adapt: Decodificar protocolo
        Adapt->>ACL: Mensaje intermedio
        ACL->>ACL: Convertir a modelo interno
        ACL->>Proc: Mensaje normalizado
        Proc->>Proc: Deduplicar + procesar
    end
```

### 8.3 Diagrama de Integración de Mapas

```mermaid
sequenceDiagram
    participant User as Usuario
    participant Web as Web Application
    participant Maps as Proveedor de Mapas

    User->>Web: Solicita vista de mapa
    Web->>Maps: Solicita tiles de mapa
    Maps-->>Web: Tiles de mapa
    Web-->>User: Mostrar mapa

    User->>Web: Consulta ubicación de vehículo
    Web->>Maps: Geocodificación de coordenadas
    Maps-->>Web: Dirección legible
    Web-->>User: Mostrar ubicación
```

### 8.4 Diagrama de Notificaciones

```mermaid
sequenceDiagram
    participant Domain as Domain Service
    participant Notify as Servicio Notificaciones
    participant User as Usuario

    Domain->>Notify: Alerta operativa
    alt Push disponible
        Notify->>User: Push notification
    else Push no disponible
        Notify->>User: Email
    else Email no disponible
        Notify->>User: SMS
    end
    Notify-->>Domain: Confirmación de envío
```

---

## 9. Decisiones Relacionadas

| ID | Decisión | Impacto en Integración |
|----|----------|----------------------|
| **DA-004** | Frecuencia de telemetría (**resuelta: 30 s nominal**, VT-TELE-001) | Define la frecuencia de recepción de mensajes. |
| **DA-005** | Capacidad inicial | Define el número de dispositivos concurrentes a soportar. |
| **ADR-011** | Fuente de telemetría móvil (**aprobada**) | El MVP usa el smartphone del conductor (`MOBILE_GPS`) con app propietaria React Native + Traccar Client SDK; ingesta directa sin Traccar Server. |
| **DA-006** | "Tiempo real" (**resuelta: p95 < 5 s**, ADR-009) | Define el SLA de latencia para visualización de ubicación. |
| **DA-010** | Monolito modular (ADR-004) | Los adaptadores de integración viven en el monolito NestJS. |
| **ADR-003 (revisada)** | Almacenamiento de telemetría (TimescaleDB) | No afecta directamente las integraciones, pero sí el procesamiento posterior. |

---

## 10. Consideraciones de Evolución

La arquitectura de integración está diseñada para evolucionar conforme a **PA-07 (Evolucionabilidad)**:

- **Nuevos fabricantes GPS:** Se agregan adaptadores sin modificar la lógica de negocio.
- **Nuevos sensores:** Se integran como nuevos tipos de eventos en el mismo flujo.
- **App móvil nativa:** Consume las mismas APIs que la Web Application.
- **Optimización de rutas:** Se integra como sistema externo separado.
- **Proveedores de mapas alternativos:** La integración con mapas es reemplazable.
- **Nuevos canales de notificación:** El servicio de notificaciones soporta nuevos canales.

---

## 11. Inconsistencias o Decisiones que Requieren Revisión

> **Nota:** No se identificaron inconsistencias críticas entre la arquitectura de integración y los documentos fuente disponibles. Sin embargo, se destacan las siguientes observaciones:

1. **Proveedores específicos:** El architecture-overview.md menciona "Mapbox/Leaflet" como proveedor de mapas. En esta vista se mantiene genérico "Proveedor de Mapas" ya que la selección del proveedor es una decisión de implementación.

2. **Servicio de notificaciones:** El architecture-overview.md referencia "S3" para almacenamiento. En esta vista se mantiene "Object Storage" genérico hasta que se defina la infraestructura.

3. **Protocolos GPS:** Los protocolos específicos de fabricantes no se documentan aquí. Se manejan exclusivamente en la capa de adaptadores del Telemetry Ingress.
