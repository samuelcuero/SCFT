# ADR-007 — Migraciones versionadas

- **ID:** ADR-007
- **Fecha:** 2026-08-24
- **Estado:** 🔶 Propuesta
- **Contexto de origen:** RNF-056/058, RES-010

## Contexto

El esquema evolucionará (particiones mensuales, catálogos, decisiones DA pendientes). DDL manual en producción es fuente de drift y despliegues irreproducibles.

## Decisión propuesta

- Scripts numerados `VNNN__descripcion.sql` versionados en el repositorio (`db/migrations/`), con `BEGIN/COMMIT` explícito.
- Aplicación **solo por pipeline** (CI/CD), en orden, idempotente de facto por tabla de control de versiones.
- Toda migración destructiva (drop/rename) requiere paso previo deprecado y nota de rollback.
- Particiones mensuales futuras: job automatizado (pg_partman o equivalente), no scripts manuales.

## Alternativas consideradas

| Alternativa | Por qué no |
|-------------|-----------|
| DDL manual / consola | Irreproducible (RNF-056), sin trazabilidad |
| Schema-push desde ORM | Menos control de migraciones complejas (datos + particiones) |

## Consecuencias

+ Entornos siempre reproducibles; onboarding trivial.
− Disciplina de equipo: prohibido tocar esquema fuera del pipeline.
