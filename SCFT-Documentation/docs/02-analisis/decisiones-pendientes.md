# Decisiones Pendientes de Análisis

Estas decisiones afectan directamente la arquitectura y deben cerrarse antes del
diseño definitivo. Cada `DA` tiene un ADR responsable (ver `04-arquitectura/05-decisiones/`).

| ID | Decisión | Impacto | ADR responsable | Estado |
|---|---|---|---|---|
| DA-001 | Fuente oficial de kilometraje | Crítico | ADR-001 | ✅ Resuelta (híbrida jerárquica) |
| DA-002 | Regla de conciliación de kilometraje | Crítico | ADR-001 | ✅ Resuelta |
| DA-003 | Método de imputación de gastos fijos | Crítico | ADR-002 | 🔶 Parcial |
| DA-004 | Frecuencia de transmisión de telemetría | Alto | ADR-003/ADR-008 | ✅ Resuelta: **30 s** (VT-TELE-001) |
| DA-005 | Capacidad inicial | Alto | ADR-008 | 🔶 |
| DA-006 | Definición cuantitativa de "tiempo real" | Alto | ADR-009 | ✅ Resuelta: **X = 5 s p95** |
| DA-007 | Política de retención | Alto | ADR-003 | 🔶 |
| DA-008 | Condiciones exactas de cierre financiero | Medio-Alto | ADR-010 | ✅ Resuelta (ADR-010 aceptada 2026-08-29): cierre manual, 5 condiciones, bloqueo 409 |
| DA-009 | Correcciones financieras post-cierre | Medio-Alto | ADR-010 | ✅ Resuelta (ADR-010 aceptada 2026-08-29): matriz de autorización + `reaperturas_autorizadas` |
| DA-012 | Tecnología del cliente móvil de telemetría | Medio-Alto | ADR-011 | ✅ Resuelta: **React Native + Traccar Client SDK** |

## DA-001. Fuente oficial del kilometraje
Determinar la fuente de verdad: odómetro físico, valor reportado por GPS, kilometraje
calculado por posiciones, o una combinación con reglas de conciliación. **Afecta:**
mantenimiento, costo/ingreso por km.

## DA-002. Regla de conciliación del kilometraje
Definir qué hacer cuando `odómetro físico ≠ GPS`. **Afecta:** ADR-001 y validación.

## DA-003. Método de imputación de gastos fijos
Definir el método definitivo (por kilometraje, tiempo, número de viajes, utilización,
porcentaje) para seguros, impuestos y depreciación. **Afecta:** RF-037, RN-030..032.
El motor configurable (ADR-002) acepta cualquier método sin cambio estructural.

## DA-004. Frecuencia de telemetría (movil, ADR-011) — ✅ RESUELTA

**Estado: resuelta tras la prueba de campo VT-TELE-001 (2026-08).** Frecuencia
nominal del MVP: **30 segundos**, con transmisión en segundo plano y pantalla
apagada validada.

Valores evaluados:

- **300 s** — descartada: insuficiente para reconstrucción detallada de ruta.
- **30 s** — **aprobada**: equilibrio verificado entre resolución de ruta,
  batería, datos, volumen (≈ 960 posiciones/viaje de 8 h; ≈ 96 000 posiciones/día
  con 100 vehículos) y continuidad (KPI-08).
- **20 s** — descartada para el MVP; queda como parámetro configurable futuro
  (RNF-066, ADR-011).

## DA-005. Capacidad inicial
Definir vehículos, dispositivos, usuarios concurrentes, mensajes por segundo/día y
retención. **Afecta:** dimensionamiento de réplicas y colas. La cierran PERF-01..06.
Referencia de volumen con la frecuencia resuelta: 120 posiciones/hora/dispositivo.

## DA-006. Definición de "tiempo real" — ✅ RESUELTA

**Estado: resuelta (ADR-009, 2026-08-28).** "Tiempo real" = SLA de latencia
extremo a extremo: **95 % de las posiciones válidas con recepción → disponible
en API / visible en mapa < 5 s (p95)**. Polling HTTP cada 5–10 s suficiente;
WebSocket/SSE diferido. Verificación empírica: PERF-04.

## DA-007. Política de retención
Definir cuánto se conservan posiciones, mensajes, eventos, auditoría, viajes y gastos.
**Afecta:** DROP PARTITION / archivado (ADR-003).

## DA-008. Cierre financiero — ✅ RESUELTA (ADR-010, 2026-08-29)

**Estado: resuelta (ADR-010 aceptada).** Un viaje pasa de `FINALIZADO` a
financieramente cerrado **solo por acción manual** del operador (`OPERADOR_DESPACHO`
o `ADMIN_FLOTA`); no hay cierre automático por tiempo. Condiciones de cierre
(verificables, RN-054):

1. Estado del viaje = `FINALIZADO`.
2. `km_final` ≥ `km_inicial` (validado).
3. Ingreso (flete bruto) > 0 registrado.
4. Gastos variables validados (estado `REGISTRADO`, no `ANULADO`).
5. Imputaciones de gastos fijos del periodo ejecutadas.

**Efecto:** `viajes.cierre_financiero` = timestamp; endpoints financieros devuelven
`409` si `cierre_financiero` no es NULL y el rol no es autorizador.

**Afecta:** tabla `cierres_financieros` y reglas de modificación (RN-054..056).

## DA-009. Correcciones financieras post-cierre — ✅ RESUELTA (ADR-010, 2026-08-29)

**Estado: resuelta (ADR-010 aceptada).** La reapertura tiene **ventana ilimitada**
(solo autorización, sin caducidad). Matriz de autorización de modificaciones
post-cierre (RN-055/056):

| Modificación | Autorización requerida | Trazabilidad |
|---|---|---|
| Flete bruto | `OPERADOR_DESPACHO` + `ADMIN_FLOTA` (doble aprobación) | `cierres_financieros` + `reaperturas_autorizadas` |
| Gasto variable | `OPERADOR_DESPACHO` | `cierres_financieros` + `reaperturas_autorizadas` |
| Imputación (re-ejecución) | `OPERADOR_DESPACHO` | `cierres_financieros` + `reaperturas_autorizadas` |
| Kilometraje (corrección auditada) | `ADMIN_FLOTA` + evidencia física | `cierres_financieros` + `reaperturas_autorizadas` |

Toda modificación recalcula indicadores afectados (RN-056) y deja rastro completo.

## DA-012. Tecnología del cliente móvil de telemetría (ADR-011) — ✅ RESUELTA

**Estado: resuelta (2026-08-28).** Cliente móvil de producción: **app propietaria
mínima en React Native + TypeScript integrando Traccar Client SDK**, que gestiona
rastreo en segundo plano, persistencia local y retransmisión ante pérdida de
conectividad. Traccar Client (app externa) fue solo herramienta de la fase de
validación técnica; **no se despliega Traccar Server** — la app transmite
directamente al contrato propio (`POST /api/v1/telemetry/positions`, ADR-005).

La abstracción `DispositivoTelemetria` (ADR-011) mantiene el dominio aislado de
esta elección. **Afecta:** RNF-063 (segundo plano, validado en VT-TELE-001),
RNF-064 (buffer), R-013..R-021.

---

## Referencia cruzada a restricciones y supuestos

- Restricciones relevantes: `RES-001..011` (publicadas en análisis del sistema y
  `04-arquitectura/06-calidad-y-restricciones/`).
- Supuestos operativos: `SUP-001..006` — condiciones de trabajo asumidas, no
  definitivas.