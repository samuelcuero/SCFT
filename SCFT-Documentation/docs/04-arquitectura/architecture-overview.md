# 04. Arquitectura del Sistema — SCTF
## architecture-overview.md

**Producto:** Sistema de Control y Telemetría de Flotas (SCTF)  
**Versión:** 1.0  
**Estado:** Finalizado (v2.0)  
**Fecha:** Agosto 2026  
**Basado en:** 00-product-vision · Documento Unificado de Requerimientos v1.1 · Especificación UX/UI v1.2

---

## 1. Propósito de este documento

Este documento establece la **visión arquitectónica global** del SCTF. Su objetivo es:

- Definir los principios que guiarán todas las decisiones técnicas.
- Presentar las vistas de alto nivel (C4 Context y Containers).
- Identificar los dominios (Bounded Contexts) y sus límites de responsabilidad.
- Destacar las tres áreas críticas del sistema (Telemetría, Kilometraje y Finanzas).
- Registrar el estado de las decisiones pendientes que condicionan el diseño detallado.
- Servir como punto de entrada al resto de documentos de arquitectura dentro del directorio `04-arquitectura/`.

Este documento **no** contiene el detalle de componentes internos, esquemas de base de datos ni contratos de API. Esos artefactos se desarrollan en los documentos hijos.

---

## 2. Principios arquitectónicos

Los siguientes principios son de cumplimiento obligatorio en todas las capas del sistema:

| ID | Principio | Descripción |
|----|-----------|-------------|
| **PA-01** | **Desacoplamiento del fabricante/fuente de telemetría** | La lógica de negocio nunca dependerá directamente del protocolo o formato de un fabricante concreto, ni del tipo de dispositivo (MVP: smartphone del conductor — ADR-011; futuro: GPS dedicado). Toda integración IoT pasará por una capa de adaptación. |
| **PA-02** | **Tolerancia a datos imperfectos** | El sistema asume que los mensajes de telemetría pueden llegar tarde, duplicados, incompletos o fuera de secuencia. |
| **PA-03** | **Trazabilidad financiera total** | Todo indicador de rentabilidad debe poder reconstruirse a partir de ingresos, gastos variables e imputaciones de gastos fijos registrados. |
| **PA-04** | **Fuente única de verdad controlada** | Cada concepto crítico (kilometraje, estado del vehículo, estado del viaje) tendrá una fuente oficial definida y reglas explícitas de conciliación. |
| **PA-05** | **Separación de dominios** | Los cambios en un dominio (ej. Telemetría) no deben obligar a modificar la lógica de otro dominio (ej. Finanzas) salvo a través de contratos claros. |
| **PA-06** | **Auditoría por defecto** | Toda modificación relevante de estado, datos financieros o configuración debe quedar registrada. |
| **PA-07** | **Evolucionabilidad** | La arquitectura de la V1 debe permitir incorporar sensores avanzados, optimización de rutas y app nativa sin reescribir el núcleo. |
| **PA-08** | **Seguridad por roles** | El acceso a funcionalidades y datos se rige estrictamente por el modelo RBAC definido en la especificación UX/UI (incluyendo la flexibilidad para empresas sin rol de mecánico). |

---

## 3. Vista de Contexto (C4 Model — Level 1)

```mermaid
graph TD
    subgraph Actores
        U_Admin["Administrador (admin)"]
        U_Oper["Operador (operador)"]
        U_Mec["Mecánico / Taller (Opcional)"]
    end

    subgraph Dispositivos IoT
        GPS["Dispositivos de telemetría<br/>(MVP: smartphone del conductor — ADR-011)"]
    end

    subgraph SCTF["Sistema SCTF (Control y Telemetría de Flotas)"]
        Core["Plataforma Central SCTF"]
    end

    subgraph Sistemas Externos
        Maps["Proveedor de Mapas (Mapbox/Leaflet)"]
        Storage["Almacenamiento de Archivos (S3)"]
        Notifications["Servicio de Notificaciones (Push/Email/SMS)"]
    end

    U_Admin -->|Gestiona flota, usuarios, configuración, finanzas y cierres| Core
    U_Oper -->|Crea viajes, monitorea ruta, gestiona mantenimiento y finanzas| Core
    U_Mec -->|Ejecuta Mantenimientos| Core

    GPS -->|Telemetría, coordenadas y eventos| Core

    Core -->|Consulta de mapas y geocodificación| Maps
    Core -->|Almacena fotografías de evidencia y vales| Storage
    Core -->|Envía alertas operativas y notificaciones| Notifications
```

## 4. Descripción de los contenedores

| **Web Application** | Interfaz de usuario (Torre de Control, Finanzas, Mantenimiento) para los roles admin, operador y mecanico. **Next.js 15 + TypeScript + Tailwind + shadcn/ui + TanStack Query + Mapbox GL JS.** El Conductor es entidad de dominio, no usuario. |
| **Mobile Tracking App** | App propietaria mínima de rastreo (**React Native + TypeScript + Traccar Client SDK**): login de dispositivo, estado de vinculación, batería y permisos GPS; rastreo en segundo plano cada 30 s. ADR-011 aprobada. |
| **API Gateway / BFF** | Punto de entrada único, autenticación, autorización y agregación de respuestas (NestJS + Clerk para identidad de usuarios; credenciales de dispositivo `X-Device-Key` para telemetría). |
| **Application Services** | Funcionalidades transversales: usuarios, roles, configuración y auditoría. |
| **Domain Service – Operación** | Vehículos, conductores, viajes, estados y disponibilidad. |
| **Domain Service – Finanzas** | Ingresos, gastos, imputación y cálculo de rentabilidad. |
| **Domain Service – Mantenimiento** | Planes preventivos, alertas y registro de servicios. |
| **Telemetry Ingress** | Recepción (`POST /api/v1/telemetry/positions`), validación estricta (Zod — RF-104), idempotencia (RF-102/RN-066) y encolado. |
| **Cola de procesamiento** | **Redis + BullMQ**: separa ingesta de procesamiento (decisión confirmada en ADR-011). |
| **Telemetry Processor** | Worker asíncrono: filtrado configurable, cálculo de distancia, actualización de posición y kilometraje. |
| **OLTP** | Datos transaccionales (viajes, gastos, vehículos, usuarios, etc.). |
| **Almacén de Telemetría** | Posiciones, mensajes e histórico de alta frecuencia — **PostgreSQL + TimescaleDB hypertables** (ADR-003 revisada). |
| **Almacenamiento de Archivos** | Evidencias fotográficas de gastos y documentos de mantenimiento. |

---

## 5. Bounded Contexts y límites de responsabilidad

El SCTF se organiza en los siguientes Bounded Contexts:

| Bounded Context | Responsabilidades principales | Contenedores involucrados |
| --- | --- | --- |
| **Operación Logística** | Vehículos, conductores, viajes, estados operativos y disponibilidad. | Domain Service Operación + Web App |
| **Finanzas** | Ingresos, gastos variables/fijos, imputación, rentabilidad, cierre financiero y reaperturas autorizadas. | Domain Service Finanzas |
| **Telemetría** | Recepción, validación, normalización, posiciones, kilometraje, fuentes de kilometraje, conciliaciones y eventos IoT. | Telemetry Ingress + Telemetry Processor + Almacén de Telemetría |
| **Mantenimiento** | Planes preventivos, alertas, registro de servicios e historial. | Domain Service Mantenimiento |
| **Identidad y Acceso** | Usuarios, roles, permisos (RBAC) y autenticación. | Application Services |
| **Auditoría y Configuración** | Registro de cambios, parámetros del sistema y catálogos. | Application Services |

> **Regla de comunicación:** Los Bounded Contexts se comunican exclusivamente a través de contratos bien definidos (eventos de dominio o APIs internas). Ningún contexto accede directamente a la base de datos de otro.

---

## 6. Áreas críticas de la arquitectura

### 6.1 Telemetría

* Volumen y velocidad de datos significativamente superiores al resto del sistema.
* Mensajes pueden llegar tarde, duplicados, incompletos o fuera de secuencia.
* Dependencia de fabricantes externos con protocolos heterogéneos.
* **Implicaciones:** Capa de adaptación (Anti-Corruption Layer) obligatoria, almacenamiento diferenciado y procesamiento asíncrono e idempotente.

### 6.2 Kilometraje

* Dato transversal que alimenta mantenimiento, costo por km e ingreso por km.
* Posibles fuentes conflictivas: odómetro físico, valor reportado por el dispositivo y cálculo por posiciones GPS.
* **Implicaciones:** Debe existir un único “Kilometraje Operativo Oficial” por vehículo y mecanismos de conciliación/registro de discrepancias; tabla `kilometraje_fuentes` para trazabilidad y `conciliaciones_km` para resolución.

### 6.3 Finanzas e Imputación

* El valor del producto depende de que el margen por viaje sea confiable y auditable.
* Existe el concepto de cierre financiero con restricciones de modificación posterior.
* Las reaperturas post-cierre requieren autorización explícita y generan auditoría completa.
* **Implicaciones:** Cálculos centralizados, deterministas y con trazabilidad completa de cada valor imputado; snapshots de indicadores al cierre; recálculo automático tras reapertura.

---

## 7. Decisiones arquitectónicas pendientes (ADRs)

| ID | Decisión | Impacto | Documento de resolución |
| --- | --- | --- | --- |
| **DA-001** | ✅ RESUELTO: Fuente oficial de kilometraje implementada con tabla `kilometraje_fuentes` | Crítico | `ADR-001` |
| **DA-002** | ✅ RESUELTO: Regla de conciliación de kilometraje implementada con tabla `conciliaciones_km` | Crítico | `ADR-001` |
| **DA-003** | Método de imputación de gastos fijos | Crítico | `ADR-002` |
| **DA-004** | ✅ RESUELTO: Frecuencia nominal de telemetría **30 s** (prueba de campo VT-TELE-001) | Alto | `ADR-003`/`ADR-008`/`ADR-011` |
| **DA-005** | Capacidad inicial (vehículos, mensajes/día, usuarios concurrentes) | Alto | `ADR-008` |
| **DA-006** | ✅ RESUELTO: "Tiempo real" = SLA p95 < 5 s recepción → API/mapa (polling 5–10 s) | Alto | `ADR-009` |
| **DA-007** | Política de retención de datos de telemetría e históricos | Alto | `ADR-003` |
| **DA-008** | ✅ RESUELTO: Condiciones de cierre financiero implementadas con tabla `cierres_financieros` | Medio-Alto | `ADR-010` |
| **DA-009** | ✅ RESUELTO: Política de correcciones financieras post-cierre implementadas con tabla `reaperturas_autorizadas` | Medio-Alto | `ADR-010` |
| **DA-010** | Estilo de arquitectura (monolito modular + pipeline asíncrono; cola Redis/BullMQ confirmada) | Alto | `ADR-004`/`ADR-011` |
| **DA-011** | Tecnología de almacenamiento de telemetría | Alto | *Superseded by ADR-003 (revisada: TimescaleDB)* |
| **DA-012** | ✅ RESUELTO: Cliente móvil = app propietaria React Native + Traccar Client SDK, ingesta directa | Medio-Alto | `ADR-011` |

> **Decisión aprobada (ADR-011, 2026-08-28):** el MVP usa el GPS/GNSS del
> smartphone del conductor como fuente de telemetría (`MOBILE_GPS`) con app
> propietaria React Native + Traccar Client SDK, frecuencia nominal 30 s e
> ingesta directa. **Estado del proyecto: arquitectura aprobada para el MVP.**

---

## 8. Atributos de calidad objetivo

| Atributo | Objetivo V1 | Notas |
| --- | --- | --- |
| **Disponibilidad del sistema** | $\ge 99,5\%$ | Según RNF |
| **Disponibilidad de recepción IoT** | $\ge 99,5\%$ | Crítico |
| **Tiempo de respuesta de consultas** | $\le 2\text{ segundos}$ | Condiciones normales |
| **Actualización de posición en mapa** | $p95 < 5\text{ s}$ recepción → API/mapa (`ADR-009`) | Polling 5–10 s; WebSocket/SSE diferido |
| **Recuperación ante desastre (RTO/RPO)** | Por definir | Debe cerrarse antes del diseño de despliegue |
| **Escalabilidad** | Soportar capacidad de `DA-005` | El diseño debe anticipar crecimiento |

---

## 9. Restricciones arquitectónicas conocidas

* La V1 es una plataforma web responsive para los roles admin, operador y mecanico. El Conductor es entidad de dominio gestionada por el Administrador (no usuario).
* **Arquitectura MVP aprobada (ADR-011, 2026-08-28):** la fuente de telemetría es el smartphone del conductor con app propietaria **React Native + Traccar Client SDK**, frecuencia nominal **30 s** (DA-004) e ingesta directa sin Traccar Server (DA-012). El dominio queda abstraído mediante `DispositivoTelemetria` (evolución futura: `DEDICATED_GPS`).
* Desacoplamiento real del fabricante/fuente de telemetría (`PA-01`).
* Un vehículo solo puede tener un estado operativo vigente y no puede tener dos viajes activos simultáneamente.
* Los cálculos financieros deben ser completamente reconstruibles.
* El sistema debe tolerar pérdida de conectividad, mensajes duplicados y datos incompletos (ingesta idempotente RF-102/RN-066).
* El rol de Mecánico es opcional; sus permisos son absorbidos por el Administrador de Flota cuando no está activo.

```mermaid
graph TB
    subgraph Frontend
        WebApp["Web Application<br/>(Next.js 15 + Tailwind + shadcn/ui<br/>+ TanStack Query + Mapbox GL JS)"]
        MobileApp["SCTF Mobile Tracking App<br/>(React Native + Traccar Client SDK)<br/>rastreo en segundo plano, 30 s"]
    end

    subgraph Backend
        API["API Gateway / BFF<br/>(NestJS + Clerk + X-Device-Key)"]
        AppServices["Application Services<br/>(Auth, Usuarios, Config, Auditoría)"]
        DomainOp["Domain Service<br/>Operación Logística"]
        DomainFin["Domain Service<br/>Finanzas"]
        DomainMaint["Domain Service<br/>Mantenimiento"]
        TelemetryIngress["Telemetry Ingress<br/>(Zod + Idempotencia RF-102)"]
        Queue["Cola de procesamiento<br/>(Redis + BullMQ)"]
        TelemetryProc["Telemetry Processor<br/>(Filtrado, Distancia,<br/>Actualización de Km)"]
    end

    subgraph Persistencia
        OLTP["Base de Datos Relacional<br/>(OLTP)"]
        TSDB["Almacén de Telemetría<br/>(PostgreSQL + TimescaleDB<br/>hypertables — ADR-003)"]
        FileStorage["Almacenamiento de Archivos<br/>(S3 o equivalente)"]
    end

    subgraph Externos
        Maps["Proveedor de Mapas<br/>(Mapbox)"]
        Notify["Servicio de Notificaciones"]
    end

    WebApp --> API
    API --> AppServices
    API --> DomainOp
    API --> DomainFin
    API --> DomainMaint

    MobileApp -->|"POST /api/v1/telemetry/positions<br/>HTTPS + X-Device-Key"| TelemetryIngress
    TelemetryIngress --> Queue
    Queue --> TelemetryProc
    TelemetryProc --> TSDB
    TelemetryProc --> DomainOp

    DomainOp --> OLTP
    DomainFin --> OLTP
    DomainMaint --> OLTP
    AppServices --> OLTP

    DomainOp --> FileStorage
    DomainFin --> FileStorage

    WebApp --> Maps
    AppServices --> Notify
    DomainMaint --> Notify
```
