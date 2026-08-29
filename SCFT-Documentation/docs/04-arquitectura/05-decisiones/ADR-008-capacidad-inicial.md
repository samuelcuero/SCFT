# ADR-008 — Capacidad inicial y dimensionamiento

- **ID:** ADR-008
- **Fecha:** 2026-08-26
- **Estado:** 🔶 Propuesta
- **Contexto de origen:** DA-005, RNF-005/022/023/024, test-strategy.md PERF-01..06

## Contexto

El dimensionamiento de la V1 requiere definir capacidad objetivo antes de cerrar
infraestructura (réplicas API/workers, tamaño cola, particiones, caching). Las
cifras afectan directamente costos y arquitectura de despliegue.

## Decisión propuesta

Cerrar la capacidad inicial mediante **pruebas de rendimiento (PERF-01..06)**
antes del despliegue productivo. Las métricas objetivo a medir y registrar:

| Parámetro | Método de cierre |
|---|---|
| Vehículos máximos | PERF-01 (CRUD concurrente) + PERF-02 (ingesta sostenida) |
| Dispositivos concurrentes | PERF-02 (ingesta a frecuencia objetivo) |
| Frecuencia de transmisión | Definida por DA-004 (resuelta: nominal **30 s**, ver ADR-011); verificada en PERF-02/03 |
| Usuarios concurrentes | PERF-01 (consultas principales < 2s p95) |
| Mensajes/segundo pico | PERF-03 (10× nominal, recuperación < 5 min) |
| Mensajes/día | Derivado de frecuencia × flota; validado en PERF-06 (100M posiciones) |
| Retención histórica | DA-007 (política) + PERF-06 (degradación acotada) |

## Consecuencias

- No hay cifras "adivinadas" en arquitectura; el dimensionamiento es empírico.
- Los resultados de PERF-01..06 se registran en este ADR como anexo tras ejecución.
- Si PERF falla, se itera arquitectura (colas, workers, índices, particiones) antes de V1.

## Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| Estimar sin pruebas | Riesgo alto de sub/sobredimensionamiento (R-007, R-010) |
| Copiar de producto similar | Contexto distinto (frecuencia GPS, mix de consultas) |

---

## Anexo (por completar tras PERF)

| Métrica | Valor objetivo | Resultado real | Fecha |
|---|---|---|---|
| Vehículos máximos | — | — | — |
| Dispositivos concurrentes | — | — | — |
| Frecuencia transmisión | — | — | — |
| Usuarios concurrentes | — | — | — |
| Msg/seg nominal | — | — | — |
| Msg/seg pico (10×) | — | — | — |
| Msg/día | — | — | — |
| Retención (meses) | — | — | — |