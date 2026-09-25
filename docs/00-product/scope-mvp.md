# Alcance MVP — SCTF

## Incluido en Versión 1.0

### Gestión de Flotas y Estados
- Registro de vehículos: placa, modelo, odómetro inicial.
- Control de estados operativos: `DISPONIBLE`, `EN_RUTA`, `EN_MANTENIMIENTO`,
  `FUERA_SERVICIO`.

### Control Financiero por Viaje
- Registro del valor bruto del flete.
- Carga de gastos variables: combustible, peajes, viáticos, parqueaderos.
- Imputación proporcional de gastos fijos: seguros, impuestos, depreciación.
- Cálculo automático del margen neto por viaje y costo operativo por km.

### Telemetría e IoT Básico

> Fuente de telemetría del MVP: GPS/GNSS del smartphone del conductor (ADR-011,
> **arquitectura aprobada tras la prueba de campo VT-TELE-001**). Frecuencia
> nominal fijada en **30 segundos** (DA-004 resuelta). Cliente móvil: app
> propietaria **React Native + TypeScript** con **Traccar Client SDK** (DA-012
> resuelta). Ver `04-arquitectura/05-decisiones/ADR-011-fuente-telemetria-movil.md`.

Dentro del MVP:

- **App móvil propietaria mínima de rastreo (React Native + Traccar Client SDK):**
  identificación/login de dispositivo, estado de vinculación con el vehículo,
  estado de rastreo, permisos GPS, batería y configuración mínima. El conductor
  no interactúa con la app durante el trayecto.
- Adquisición de posiciones vía GPS/GNSS del smartphone, con transmisión
  automática en segundo plano a frecuencia nominal de **30 segundos**. La
  prueba con pantalla apagada continúa pendiente de evidencia física.
- Almacenamiento local en el dispositivo ante pérdida de cobertura y
  **retransmisión idempotente** al reconectar (clave `deviceId + timestamp`).
- Ingesta directa al adaptador OsmAnd (`GET /api/v1/telemetry/osmand`, ADR-005),
  sin Traccar Server ni intermediarios; validación y filtrado en el backend.
- Registro de timestamps de adquisición (`t_dispositivo`) y de recepción (`t_recepcion`).
- Almacenamiento histórico de posiciones (PostgreSQL + TimescaleDB — ADR-003).
- Visualización de posición actual (SLA de latencia < 5 s p95 — ADR-009).
- Reconstrucción de ruta desde la secuencia temporal de posiciones válidas.
- Cálculo de distancia a partir de posiciones (suma de segmentos entre posiciones
  válidas consecutivas — RN-061, ADR-001); conceptos de distancia planificada vs.
  real.
- Detección de movimiento/parada.
- Asociación entre dispositivo, conductor y vehículo, con auditoría de cambios.
- Detección de dispositivos que dejaron de reportar (RF-057, RF-101).

Fuera de alcance:

- Instalación de GPS físico dedicado (presupuesto del MVP no lo incluye).
- Lectura de CAN Bus.
- Sensores físicos adicionales.
- Telemetría mecánica avanzada (RPM, temperatura de motor, nivel real de combustible):
  un GPS de smartphone no puede proveerla.
- Diagnóstico directo del vehículo.
- Frecuencia de transmisión inferior a 30 s (20 s = parámetro configurable futuro).
- Funcionalidades de gestión en la app móvil (la app es solo agente de rastreo).

### Mantenimiento Preventivo
- Alertas configurables según odómetro acumulado por la telemetría.

---

## Fuera de Alcance (Versiones Futuras)

- Optimización de rutas mediante Inteligencia Artificial o algoritmos de tráfico
  denso.
- Sensores avanzados de carga:
  - Temperatura en frío.
  - Apertura de puertas.
  - Sensor de nivel de combustible.
- Facturación electrónica automatizada ante entidades tributarias.
- App móvil de gestión para conductores (interacción conductor–sistema). La app
  móvil del MVP es un **agente de rastreo minimalista**, no una interfaz de
  usuario del sistema para el conductor (el conductor no es usuario — RN-004,
  D-T07); la interfaz web sigue siendo adaptativa.

---

## Nota de arquitectura

La arquitectura (ver `04-arquitectura/`) debe permitir evolución futura sin
convertir funcionalidades fuera de alcance en complejidad innecesaria de la V1.
Los Bounded Contexts identificados en `02-analisis/domain-model.md` respetan
esta frontera.

## Trazabilidad

Origen: visión del producto §4. Consumido por `01-requerimientos/srs.md` y
`04-arquitectura/architecture-overview.md` (límites del sistema).
