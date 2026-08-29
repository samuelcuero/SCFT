# 00-product-vision.md: Sistema de Control y Telemetría de Flotas (SCTF)

---

## 1. Resumen Ejecutivo
El **Sistema de Control y Telemetría de Flotas (SCTF)** es una plataforma integral de gestión logística e IoT diseñada para centralizar el monitoreo operativo, el rastreo geográfico en tiempo real y el control financiero de empresas con flotas de transporte de carga. 

El sistema busca reemplazar la gestión fragmentada (hojas de cálculo, reportes informales por mensajería) por una solución unificada que permita visibilidad de costos por kilómetro, margen por viaje y mantenimiento preventivo.

---

## 2. Definición de la Visión del Producto

| Elemento | Definición |
| :--- | :--- |
| **Nombre del Producto** | Sistema de Control y Telemetría de Flotas (SCTF) |
| **Problema** | La falta de visibilidad en tiempo real de la ubicación de los camiones y la dispersión de datos financieros genera costos operativos ocultos, descontrol en el margen real por viaje y retrasos en mantenimientos. |
| **Usuarios Objetivo** | Administradores de flota, coordinadores de logística, directores financieros y conductores. |
| **Propuesta de Valor** | Unificar la telemetría GPS con la contabilidad operativa del vehículo para calcular automáticamente la rentabilidad neta por viaje y el costo real por kilómetro recorrido. |
| **Diferenciador** | Integración directa entre el rastreo físico por sensores (IoT) y la liquidación financiera del viaje en una sola plataforma. |

---

## 3. Declaración del Problema (Problem Statement)

* **Problema:** Las empresas de transporte operan con baja visibilidad de sus márgenes financieros reales y dependen de reportes manuales para conocer la ubicación de sus camiones.
* **A quién afecta:** Gerentes de operaciones, coordinadores logísticos y propietarios de flotas.
* **Impacto actual:** 
  * Imprecisión en el cálculo del margen neto de cada viaje por omisión de gastos fijos y variables.
  * Ineficiencia en la programación de mantenimientos por falta de registro automatizado de kilometraje.
  * Tiempos muertos e incertidumbre sobre la disponibilidad real de la flota (*En ruta*, *Mantenimiento*, *Disponible*).
* **Solución propuesta:** Una plataforma centralizada web/móvil conectada a dispositivos de rastreo que automatice la recolección de kilometraje, el monitoreo geográfico y el balance de ingresos/gastos por viaje.

> **Fuente de telemetría (MVP — arquitectura aprobada):** SCTF obtiene la información de ubicación y telemetría del **GPS/GNSS del smartphone utilizado por el conductor** (ADR-011, aceptada tras la prueba de campo VT-TELE-001), con frecuencia nominal de **30 segundos** (DA-004 resuelta) y transmisión automática en segundo plano. El motor de rastreo es el **Traccar Client SDK** integrado en una **app móvil propietaria mínima (React Native + TypeScript)** que transmite directamente al backend del SCTF, sin Traccar Server ni hardware GPS dedicado. La arquitectura abstrae la fuente (`DispositivoTelemetria`) para soportar en el futuro GPS dedicado y otros dispositivos telemáticos.

### Principio Operativo

La adquisición de telemetría debe requerir **intervención mínima del conductor**.

El conductor **no** es responsable de registrar manualmente posiciones, distancias
ni eventos de ruta: el smartphone actúa como agente automático de adquisición y
transmisión mientras el conductor realiza la operación física de conducir.

> **Principio arquitectónico:** el smartphone es únicamente el sensor de adquisición
> y transmisión; toda la lógica de negocio, validación, filtrado, cálculo de
> distancias y persistencia reside en el backend del SCTF (ADR-011).

---

## 4. Alcance del Producto (Product Scope)

### 4.1. Incluido en Versión 1.0 (MVP)
* **Gestión de Flotas y Estados:** Registro de vehículos (placa, modelo, odómetro inicial) y control de estados (*Disponible*, *En Ruta*, *En Mantenimiento*, *Fuera de Servicio*).
* **Control Financiero por Viaje:**
  * Registro del valor bruto del flete.
  * Carga de gastos variables (combustible, peajes, viáticos, parqueaderos).
  * Imputación proporcional de gastos fijos (seguros, impuestos, depreciación).
  * Cálculo automático del margen neto por viaje y costo operativo por km.
* **Telemetría e IoT Básico:**
  * Recepción de posiciones desde el GPS/GNSS del smartphone del conductor (fuente MVP — ADR-011, aprobada).
  * App móvil propietaria mínima (React Native + Traccar Client SDK): rastreo automático en segundo plano (validado con pantalla apagada — VT-TELE-001), frecuencia nominal 30 s, almacenamiento local y retransmisión ante pérdida de cobertura.
  * Mapa en tiempo real con la ubicación del vehículo (SLA de latencia < 5 s p95 — ADR-009) y actualización del kilometraje (suma de segmentos GPS filtrados — ADR-001).
* **Módulo de Mantenimiento Preventivo:** Alertas configurables según el odómetro acumulado por la telemetría.

### 4.2. Fuera de Alcance (Versiones Futuras)
* Optimización de rutas mediante Inteligencia Artificial o algoritmos de tráfico denso.
* Instalación de dispositivos GPS físicos dedicados (no forma parte del presupuesto del MVP — ADR-011).
* Lectura de CAN Bus, sensores adicionales, telemetría mecánica avanzada y diagnóstico directo del vehículo (un GPS de smartphone no puede proveer RPM, temperatura de motor ni nivel real de combustible).
* Sensores avanzados de carga (temperatura en frío, apertura de puertas, sensor de nivel de combustible).
* Facturación electrónica automatizada ante entidades tributarias.
* App móvil de gestión para conductores (interacción conductor–sistema). La app móvil del MVP es un **agente de rastreo minimalista** (login de dispositivo, estado de vinculación, batería y permisos GPS); el conductor no es usuario del sistema (RN-004, D-T07).
* Frecuencia de telemetría inferior a 30 s (20 s queda como parámetro configurable futuro, no como ajuste del MVP — ADR-011).

---

## 5. Perfiles de Usuario (User Personas)

1. **Administrador (admin):**
   * **Necesidad:** Saber dónde está cada vehículo y coordinar la asignación de viajes según disponibilidad; gestionar usuarios, configuración y cierres.
2. **Operador (operador):**
   * **Necesidad:** Registrar fletes, auditar gastos, evaluar rentabilidad y gestionar mantenimiento; absorbe funciones financieras del analista.
3. **Mecánico / Encargado de Mantenimiento (mecanico, opcional):**
   * **Necesidad:** Recibir alertas cuando un camión cumpla su ciclo de kilometraje para preventivos.

> El Conductor es **entidad de dominio** (datos del viaje), no usuario del sistema (RN-004, D-T07).

---

## 6. Métricas de Éxito (KPIs)
* **Precisión de Costos:** Reducción del 100% de discrepancias entre gastos reportados y calculados al cierre de viaje.
* **Disponibilidad del Sistema:** 99.5% de tiempo de actividad en la recepción de datos de los dispositivos de rastreo.
* **Reducción de Tiempos Muertos:** Disminución del 15% en el tiempo entre la finalización de un viaje y la asignación del siguiente.