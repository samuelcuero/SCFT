# KPIs — SCTF

## Métricas de Éxito

| ID | KPI | Meta | Origen | Verificación |
|---|---|---|---|---|
| KPI-01 | Precisión de Costos | Reducción del **100%** de discrepancias entre gastos reportados y calculados al cierre de viaje | visión §6 | test-strategy §3.1 (CA-010, CA-014, CA-030) |
| KPI-02 | Disponibilidad del Sistema (IoT) | **99,5%** de tiempo de actividad en recepción de datos GPS | visión §6 / RNF-007 | PERF-02, ADR-003 |
| KPI-03 | Reducción de Tiempos Muertos | **15%** de disminución en el tiempo entre finalización de un viaje y asignación del siguiente | visión §6 | test-strategy E2E-04/05 |

## KPIs de telemetría móvil (ADR-011)

> Nivel de certeza: **validado en prueba de campo VT-TELE-001** (2026-08). La
> frecuencia nominal quedó fijada en **30 segundos** (DA-004 resuelta). Las metas
> se verificarán en pruebas de rendimiento (PERF-02/03/04). Las fórmulas son
> normativas.

| ID | KPI | Definición | Meta | Nivel de certeza |
|---|---|---|---|---|
| KPI-04 | Tasa de Entrega de Telemetría | posiciones recibidas / posiciones esperadas (esperadas ≈ tiempo operativo / 30 s) | ≥ 95% | Validación preliminar; verificación PERF-02/03 |
| KPI-05 | Latencia de Telemetría | `t_recepcion − t_dispositivo` por posición (p95) | ≤ 5 s (coherente con ADR-009) | Validación preliminar; verificación PERF-04 |
| KPI-06 | Disponibilidad de Datos GPS | tiempo con posiciones válidas / tiempo operativo | ≥ 95% | Validación preliminar |
| KPI-07 | Cobertura de Reconstrucción de Ruta | segmentos reconstruibles / segmentos esperados | ≥ 90% | Validación preliminar |
| KPI-08 | Duración de Huecos de Telemetría | duración de los intervalos sin posiciones válidas durante operación (gap) | p95 < 5 min; sin gaps > 30 min en operación normal | Validación preliminar |

### Definiciones operativas (telemetría)

- **Posición esperada:** la que debería haber llegado si el dispositivo transmitió
  durante todo el intervalo operativo a la frecuencia nominal (**30 segundos**,
  DA-004 resuelta).
- **Hueco de telemetría (gap):** intervalo ≥ 2× la frecuencia nominal (≥ 60 s) sin
  posiciones válidas para un vehículo en operación. Los huecos se registran como
  eventos (`eventos_telemetria`) para alimentar KPI-08 y RF-101.
- **Posición válida:** supera la validación (RF-051) y queda clasificada `VALIDA`
  (RN-059). Las posiciones `INVALIDA` o `FILTRADA` no cuentan para KPI-06/07.

## Definiciones operativas

- **Discrepancia de costos:** diferencia entre gastos registrados manualmente vs.
  calculados por el sistema (variables + fijos imputados). La meta del 100%
  implica automatización completa y cierre financiero auditado (RN-054/055).
- **Disponibilidad IoT:** porcentaje de tiempo en que el endpoint de ingesta
  (`POST /api/v1/telemetry/positions`) acepta y encola tramas válidas. Excluye
  ventanas de mantenimiento programado.
- **Tiempo muerto inter-viaje:** delta entre `viajes.fecha_fin_real` y la
  `fecha_inicio` del siguiente viaje del mismo vehículo. Medido en entorno
  productivo tras carga representativa.

## Referencias cruzadas

- Riesgos relacionados: R-001 (kilometraje), R-005/006 (cálculo financiero),
  R-003 (conectividad), R-013..R-021 (telemetría móvil).
- Requisitos no funcionales: RNF-001, RNF-003, RNF-006, RNF-007, RNF-063..067.
- Pruebas de rendimiento: PERF-01, PERF-02, PERF-04.
- Decisiones: ADR-011 (fuente móvil, aprobada), DA-004 (frecuencia 30 s, resuelta),
  ADR-009 (tiempo real, X = 5 s), ADR-001 (kilometraje), ADR-005 (protocolo).