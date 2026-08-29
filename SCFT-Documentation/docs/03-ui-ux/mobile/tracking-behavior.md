# Comportamiento de Rastreo — SCTF Mobile Tracking App

> Comportamiento en ejecución: segundo plano, frecuencia nominal, buffering,
> retransmisión idempotente y manejo de fallos. Validado en campo (VT-TELE-001).

---

## 1. Ciclo de adquisición y transmisión

```text
[App en segundo plano — Foreground Service (Android) / background location (iOS)]
    ↓ cada 30 s (DA-004)
GPS/GNSS → posición (lat, lng, precision_m, velocidad, rumbo, altitud, motion, batería)
    ↓
Traccar Client SDK: persistencia local inmediata (SQLite)
    ↓ conectividad disponible
Lote → POST /api/v1/telemetry/positions (HTTPS, X-Device-Key — RF-103)
    ↓
202 aceptado → el servidor encola (Redis/BullMQ), valida (Zod — RF-104),
               deduplica (RN-066) y filtra (RF-105)
```

Reglas:

1. La posición se **persiste localmente antes** de intentar enviarla: ninguna
   posición se pierde por fallo de red o de la app (RNF-064, RNF-009).
2. `idMensaje` se genera **determinísticamente** como función de
   `deviceId + timestamp` (RF-102/RN-066): retransmisiones producen el mismo
   identificador → idempotencia garantizada por el índice único del servidor.
3. Timestamps siempre en **UTC** (`tDispositivo`); nunca hora local (RNF-067).

## 2. Operación en segundo plano (RNF-063 — validada en VT-TELE-001)

| Plataforma | Mecanismo |
|---|---|
| Android | Foreground Service con notificación persistente "Rastreo SCTF activo"; exclusión de optimización de batería solicitada al usuario |
| iOS | Background location updates con capability correspondiente; el SDK gestiona las ventanas de ejecución |

Comportamiento validado en campo: pantalla apagada durante la operación completa,
recepción continua cada 30 s (CA-031, mitiga R-015).

## 3. Pérdida de conectividad (R-016 / RNF-064)

```text
Sin red → las posiciones se acumulan en el buffer local (SQLite)
Red restablecida → retransmisión de TODO el buffer en orden temporal de adquisición
                 → lotes ≤ 500 posiciones (LoteTelemetria)
                 → el servidor procesa en orden t_dispositivo y deduplica por idMensaje
```

- El kilometraje y la ruta **no se corrompen**: el worker ordena por
  `timestamp` de adquisición antes de calcular (CA-036).
- Indicador visible en la app: nº de posiciones pendientes en buffer.

## 4. Manejo de fallos

| Fallo | Comportamiento de la app |
|---|---|
| GPS sin señal | No se genera posición; se muestra "sin señal GPS"; el servidor detecta el hueco (RF-101, KPI-08) |
| Credencial revocada (401) | Detiene transmisión; pantalla de bloqueo; contactar Administrador (CA-037) |
| 429 (tasa) | Reintento con backoff exponencial; el buffer no se descarta |
| 4xx/5xx persistente | Reintento con backoff; las posiciones permanecen en buffer local |
| SO suspende la app | El SDK/foreground service minimiza el riesgo (R-015, validado); si ocurre, detección de silencio en servidor (RF-101) |
| App cerrada por el conductor (R-018) | Detección de silencio en servidor + alerta SIN_COMUNICACION |
| Dispositivo sin batería (R-013) | Al reiniciar, retransmite lo bufferado si el SO preservó SQLite; hueco registrado en servidor |

## 5. Privacidad y límites de datos

- La app **solo** recoge datos de posición/batería del dispositivo asignado; sin
  cámara, micrófono ni contactos.
- Sin interacción del conductor: la notificación persistente informa que el
  rastreo está activo (transparencia).
- Los umbrales de calidad (precisión, velocidad creíble, salto) se evalúan en el
  servidor (RN-065) — el cliente no descarta posiciones, solo las reporta con
  `precisionM` real (RF-104).

## 6. Referencias

- ADR-011 (aprobada), ADR-005 (contrato de ingesta), ADR-009 (SLA latencia).
- `01-requerimientos/`: RF-095..107, RNF-063..068, CA-031..039.
- `04-arquitectura/04-vistas-especializadas/telemetria-architecture.md` (§2.1, §11.1-bis).
- `06-api/openapi.yaml` (`POST /telemetry/positions`, schema `TramaTelemetria`).
