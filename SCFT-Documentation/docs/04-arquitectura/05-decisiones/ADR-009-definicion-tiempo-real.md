# ADR-009 — Definición cuantitativa de "tiempo real"

- **ID:** ADR-009
- **Fecha:** 2026-08-26 (Actualizado: 2026-08-28 — valor objetivo formalizado tras aprobación de arquitectura MVP)
- **Estado:** ✅ Aceptada (valor objetivo X = 5 s, sujeto a verificación empírica PERF-04)
- **Contexto de origen:** DA-006, RNF-004, test-strategy.md PERF-04, telemetria-architecture.md, ADR-011

## Contexto

El término "tiempo real" se usa en requisitos (RNF-004, RF-055) sin definición
cuantitativa. Se necesita un SLA medible para:
- Latencia recepción → visualización en mapa.
- Latencia recepción → actualización odómetro/alertas.
- Diseño de polling vs WebSocket/SSE entre SPA y API.

Con la frecuencia nominal de telemetría fijada en **30 segundos** (DA-004, ADR-011), una posición "nueva" llega como máximo cada 30 s por vehículo; la latencia de procesamiento/visualización debe ser marginal frente a ese ciclo.

## Decisión

Definir "tiempo real" como **SLA de latencia de extremo a extremo** medido en
entorno de staging con carga representativa (PERF-04), con objetivo:

> **95 % de las posiciones válidas: recepción en ingesta → disponible para
> consulta en API / visible en mapa < 5 segundos.**

Justificación del valor: con ciclo de adquisición de 30 s, X = 5 s (< 20 % del ciclo) mantiene la percepción de seguimiento en vivo; polling HTTP cada 5–10 s es suficiente, evitando la complejidad de WebSocket/SSE en el MVP (coherente con el stack aprobado: Next.js + TanStack Query).

## Consecuencias

- X = 5 s → **polling HTTP cada 5–10 s es suficiente** (TanStack Query con refetch interval); WebSocket/SSE queda como extensión futura si el producto lo exige.
- El valor X se propaga a:
  - `telemetria-architecture.md` (ventana de deduplicación, §8).
  - `deployment-architecture.md` (sizing Redis, workers).
  - `test-strategy.md` (PERF-04 criterion).

## Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| "Lo más rápido posible" | No verificable; no guía decisiones técnicas |
| X ≤ 3 s (WebSocket/SSE + cache caliente) | Complejidad operativa injustificada con ciclo de 30 s |
| X = 10 s | Descartado como objetivo formal; 5 s es alcanzable con el pipeline cola → worker → TimescaleDB y da margen antes de revisar a 10 s |

---

## Anexo (por completar tras PERF-04)

| Métrica | Valor objetivo (X) | Resultado real (p95) | Fecha |
|---|---|---|---|
| Recepción → API | < 5 s | — | — |
| Recepción → Mapa | < 5 s | — | — |
| Recepción → Odómetro actualizado | < 5 s | — | — |