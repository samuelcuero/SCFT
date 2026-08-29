# SCTF Mobile Tracking App — Documentación Móvil

> **Fase:** 08 (Plan 2.2). Aplicación móvil propietaria del MVP (ADR-011 **aprobada**
> tras la prueba de campo VT-TELE-001; DA-012 resuelta).

## 1. Qué es (y qué no es)

La **SCTF Mobile Tracking App** es una aplicación **React Native + TypeScript**
que integra el **Traccar Client SDK** como motor de rastreo. Su único propósito es
actuar como **agente de adquisición y transmisión** de telemetría:

```
Teléfono → obtener GPS → transmitir (cada 30 s)
SCTF     → recibir → validar → procesar → almacenar → calcular → analizar → visualizar
```

> **Principio arquitectónico (ADR-011):** el smartphone es **solo el origen de la
> telemetría**; toda la lógica de negocio vive en el backend del SCTF.

**No es** una interfaz de usuario del sistema: el conductor no es usuario (RN-004,
D-T07) y **no interactúa con la app durante el trayecto**. No hay gestión de viajes,
gastos, mantenimientos ni reportes en la app (fuera de alcance).

| Documento | Contenido |
|---|---|
| [app-specification.md](app-specification.md) | Pantallas, funcionalidad mínima, autenticación de dispositivo, no-objetivos |
| [tracking-behavior.md](tracking-behavior.md) | Comportamiento de rastreo: segundo plano, 30 s, buffer offline, retransmisión idempotente, manejo de errores |

## 2. Stack y decisiones congeladas

| Aspecto | Decisión | Referencia |
|---|---|---|
| Framework | React Native + TypeScript (unificación del stack TS) | ADR-011 |
| Motor de rastreo | Traccar Client SDK (segundo plano, persistencia local, reintentos) | ADR-011, DA-012 resuelta |
| Frecuencia nominal | **30 segundos** (20 s = parámetro futuro) | DA-004 resuelta, RNF-066 |
| Ingesta | Directa: `POST /api/v1/telemetry/positions` + `X-Device-Key` — **sin Traccar Server** | ADR-005, RF-103 |
| Idempotencia | `idMensaje` derivado determinísticamente de `deviceId + timestamp` | RF-102/RN-066 |
| Validación en campo | VT-TELE-001: segundo plano con pantalla apagada, recepción continua | CA-031 |

## 3. Requisitos que implementa

- **RF:** RF-095 (transmisión automática), RF-096 (segundo plano), RF-102 (retransmisión idempotente), RF-103 (autenticación de dispositivo).
- **RNF:** RNF-063 (segundo plano), RNF-064 (tolerancia a desconexión), RNF-066 (consumo/frecuencia), RNF-067 (integridad temporal UTC), RNF-068 (credenciales).
- **Riesgos mitigados:** R-013..R-021 (ver `02-analisis/riesgos.md`).
