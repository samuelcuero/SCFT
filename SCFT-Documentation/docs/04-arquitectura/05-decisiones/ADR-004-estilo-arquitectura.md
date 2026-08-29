# ADR-004 — Estilo arquitectónico

- **ID:** ADR-004
- **Fecha:** 2026-08-24
- **Estado:** 🔶 Propuesta
- **Contexto de origen:** RNF-022…029, análisis §48

## Contexto

El SCTF combina transacciones, alta frecuencia GPS y cálculos financieros. Equipo pequeño, alcance MVP, cinco contextos de dominio ya identificados.

## Decisión propuesta

**Monolito modular en capas (MVC) + pipeline asíncrono de telemetría** (Ingest → cola → Workers):

- Un solo despliegue de API con módulos por contexto (`architecture-overview.md` §3) y regla de dependencias entre capas/módulos.
- La única pieza separada es la ruta IoT, para no sacrificar RNF-003 ni la disponibilidad de ingesta.

## Alternativas consideradas

| Alternativa | Por qué no |
|-------------|-----------|
| Microservicios por contexto | Costo operativo (orquestación, trazabilidad distribuida) injustificable para el equipo/escala V1 |
| Monolito sin workers | Picos GPS bloquearían operación (viola RNF-003) |
| Serverless total | Latencias/fríos incompatibles con RNF-001; lock-in fuerte |

## Consecuencias

+ Despliegue simple, transacciones locales ACID para finanzas.
+ Extracción futura por contexto posible (fronteras ya forzadas).
− Requiere disciplina: linters/arquitectura-tests que impidan acoplamientos entre módulos.
