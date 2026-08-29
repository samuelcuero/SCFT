# ADR-011 — Uso del smartphone como fuente de telemetría (MVP)

- **ID:** ADR-011
- **Fecha:** 2026-08-27 (Actualizado: 2026-08-28 tras prueba de campo VT-TELE-001)
- **Estado:** ✅ Aceptada para MVP (Arquitectura aprobada para MVP)
- **Contexto de origen:** Restricciones de presupuesto del MVP, RF-045..052, RF-095..101, DA-004 (resuelta), DA-012 (resuelta)
- **Tecnología del cliente móvil:** App móvil propietaria mínima en **React Native + TypeScript** integrando **Traccar Client SDK**
- **Frecuencia nominal de telemetría:** **30 segundos** (validada en prueba de campo VT-TELE-001 con pantalla apagada en segundo plano)

> **Decisión oficial de arquitectura para el MVP:**
> - **Fuente móvil oficial:** Smartphone del conductor con GPS/GNSS como fuente primaria de telemetría.
> - **Motor de rastreo:** Traccar Client SDK integrado en aplicación móvil React Native propietaria (gestiona segundo plano, persistencia local y reintentos automáticos sin conexión).
> - **Sin dependencia de Traccar Server:** La aplicación móvil transmite directamente al backend NestJS del SCTF mediante HTTPS (`POST /api/v1/telemetry/positions`).
> - **Frecuencia nominal:** 30 segundos cerrada y aprobada. (20 s descartado para MVP por balance óptimo de consumo de batería, datos y volumen de almacenamiento: ≈960 posiciones/viaje de 8 h).
> - **Principio arquitectónico:** El smartphone es únicamente el sensor de adquisición y transmisión. Toda la lógica de negocio, validación (Zod), filtrado de espurias, cálculo de distancias ($\sum d(P_i, P_{i+1})$), máquinas de estado y persistencia reside exclusivamente en el backend del SCTF.

## Contexto

El sistema requiere información de ubicación para realizar seguimiento de vehículos,
reconstrucción de rutas, cálculo de distancias, detección de movimiento/parada y
generación de eventos de telemetría.

Inicialmente se contempló el uso de dispositivos GPS físicos instalados en los
vehículos. Sin embargo, el presupuesto disponible para el MVP **no permite la
adquisición e instalación de hardware GPS dedicado**.

Además, un principio operativo fundamental del producto es **minimizar la interacción
requerida del conductor durante la operación**: el conductor no es usuario del sistema
(RN-004, D-T07) y no debe responsabilizarse del registro manual de posiciones,
distancias ni eventos de ruta.

La prueba de campo **VT-TELE-001** completó la validación técnica requerida:
- Rastreo en segundo plano con pantalla apagada continuo y estable.
- Intervalo nominal de 30 segundos validado con recepción continua.
- Almacenamiento local en el dispositivo ante pérdida de cobertura celular y retransmisión idempotente al reconectar.

## Decisión

1. **Fuente de telemetría MVP:** Se adopta formalmente el **GPS/GNSS del smartphone
   utilizado por el conductor** (`tipo_fuente = MOBILE_GPS`).
2. **Aplicación móvil mínima:** Se desarrollará una aplicación móvil ligera en
   **React Native + TypeScript**, cuyo único propósito es autenticarse como dispositivo,
   mostrar el estado de vinculación con el vehículo, estado de batería y permisos de GPS,
   ejecutando en segundo plano el motor de rastreo.
3. **Motor de rastreo integrado (Traccar Client SDK):** Se integra el paquete SDK oficial
   de Traccar para React Native para resolver la persistencia local SQLite/offline,
   la gestión de ciclo de vida en segundo plano (Android Foreground Service / iOS background location)
   y los reintentos ante desconexión.
4. **Ingesta directa sin intermediarios:** La aplicación móvil transmite directamente
   a la API de Telemetría del SCTF (`POST /api/v1/telemetry/positions`) mediante HTTPS y
   autenticación a nivel de dispositivo (`X-Device-Key` / device token). No se despliega ni
   se depende de Traccar Server.
5. **Frecuencia de muestreo y transmisión:** Frecuencia fija nominal de **30 segundos**.
   El intervalo de 20 segundos queda como parámetro de configuración futura, no para el MVP.
6. **Pipeline de procesamiento asíncrono:**
   - Ingesta rápida con validación de esquema con **Zod** y control de idempotencia (`deviceId + timestamp`).
   - Encolamiento inmediato en **Redis / BullMQ**.
   - Procesamiento en workers asíncronos: descarte de espurias (precisión > umbral, salto inverosímil),
     cálculo de distancia incremental, actualización de estado de vehículo y persistencia en **TimescaleDB**.

## Arquitectura resultante

```text
┌───────────────────────────────────────────────────────────┐
│                    Driver Smartphone                      │
│                                                           │
│           SCTF Mobile Tracking App (React Native)         │
│           └── Traccar Client SDK (Background + Offline)   │
│                 └── GPS/GNSS (30 s nominal interval)      │
└─────────────────────────────┬─────────────────────────────┘
                              │ HTTPS (POST /api/v1/telemetry/positions)
                              │ Autenticación X-Device-Key (Device Token)
                              ▼
┌───────────────────────────────────────────────────────────┐
│                    SCTF Backend (NestJS)                  │
│                                                           │
│  TelemetryModule                                          │
│  ├── IngestionController (Validación Zod e Idempotencia)  │
│  └── IngestionService ──► Redis / BullMQ                  │
└─────────────────────────────┬─────────────────────────────┘
                              │
                              ▼
┌───────────────────────────────────────────────────────────┐
│                 Telemetry Worker (BullMQ)                 │
│                                                           │
│  Validación ──► Filtrado (Spikes/Precisión) ──► Distancia │
└─────────────────────────────┬─────────────────────────────┘
                              │
                              ▼
┌───────────────────────────────────────────────────────────┐
│             PostgreSQL 15+ + TimescaleDB                  │
│                                                           │
│  • Datos transaccionales (Vehículos, Viajes, etc.)        │
│  • Hypertables de Telemetría (posiciones_telemetria)      │
└─────────────────────────────┬─────────────────────────────┘
                              │
                              ▼
┌───────────────────────────────────────────────────────────┐
│              Next.js 15 Web Application                   │
│                                                           │
│  Mapbox GL JS • TanStack Query • Tailwind • shadcn/ui     │
│  Monitoreo en vivo • Distancia Planificada vs Real        │
└───────────────────────────────────────────────────────────┘
```

## Razones

- **Cero inversión en hardware:** Elimina la barrera de capital de compra e instalación de hardware telemático dedicado.
- **Unificación tecnológica:** Todo el stack de desarrollo se consolida en **TypeScript** (Next.js en frontend, NestJS en backend, React Native en móvil).
- **Robusted en segundo plano probada:** Reutiliza el motor de Traccar Client SDK especializado en gestión de ahorro de batería de Android/iOS y buffering local.
- **Aislamiento del dominio:** El backend trata al smartphone como un `DispositivoTelemetria` genérico. En el futuro, incorporar dispositivos GPS dedicados (`DEDICATED_GPS`) requerirá únicamente configurar un nuevo dispositivo sin tocar el dominio.
- **Carga predecible y controlada:** El intervalo de 30 s genera un volumen manejable (≈96 000 posiciones/día para 100 vehículos) que TimescaleDB y BullMQ procesan con latencias de milisegundos.

## Consecuencias

### Positivas

- Reducción drástica del time-to-market del MVP.
- Cero fricción de interacción para el conductor durante el trayecto.
- Tolerancia a zonas sin cobertura celular gracias a la cola interna del SDK móvil.
- Control total de la API de ingesta sin depender de software de servidor de terceros.

### Negativas y Mitigaciones

- **Deriva y precisión variable del GPS móvil:** Se mitiga con filtros de calidad en worker (descarte si `accuracy > 50 m` o velocidad aparente $> 160\text{ km/h}$).
- **Restricciones de batería del smartphone:** El SDK gestiona servicios en primer plano con notificación persistente para evitar que el SO destruya el proceso.
- **Retransmisión de posiciones acumuladas (ráfagas post-desconexión):** La ingesta procesa lotes de posiciones históricas ordenándolas por `timestamp` de adquisición antes del cálculo de odometría.
- **Riesgo de vinculación errónea:** Reglas estrictas de asociación dispositivo ↔ vehículo con auditoría obligatoria.

## Evolución futura

El modelo de dominio mantiene la entidad abstracta **`DispositivoTelemetria`** con discriminador `tipo_fuente`:
- `MOBILE_GPS` (Implementado y aprobado en el MVP).
- `DEDICATED_GPS` (Soporte futuro para hardware telemático OBD-II / cableado).

## Relación con otras decisiones

| ADR / DA | Relación |
|---|---|
| ADR-001 | Con `MOBILE_GPS` no hay odómetro reportado por bus CAN. El kilometraje se calcula por sumatoria de segmentos GPS filtrados entre anclas de odómetro físico. |
| ADR-003 | Persistencia en PostgreSQL + TimescaleDB (hypertables con particionado por tiempo UTC y compresión). |
| ADR-004 | Backend monolítico modular NestJS con módulo `TelemetryModule` y workers BullMQ. |
| ADR-005 | Ingesta canónica HTTPS JSON (`POST /api/v1/telemetry/positions`) con autenticación por `X-Device-Key`. |
| ADR-009 | Definición de tiempo real con SLA < 5 s para visualización en mapa de posiciones válidas. |
| DA-004 | **Resuelta:** Frecuencia nominal fijada en 30 segundos. |
| DA-012 | **Resuelta:** Cliente móvil adoptado como React Native + Traccar Client SDK. |
