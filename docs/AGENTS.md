# AGENTS.md — SCTF Documentation Repository

## What this repo is

Specification and design documentation for SCTF (Sistema de Control y Telemetría de Flotas). All work is editing markdown/mmd/yaml

## Key conventions

- **Language:** Spanish for prose; technical identifiers in English/Spanish per glossary §1.
- **Glossary is SSOT:** `docs/glossary.md` is frozen. Terms defined there (states, roles, classifications) cannot vary across documents. New terms require a `D-Txx` decision in the glossary first, then propagation.
- **ADRs are immutable:** never renumber existing ADRs. New decisions use the next free number in `04-arquitectura/05-decisiones/`.
- **Diagrams:** prefer Mermaid (`.mmd` or inline blocks). PNG is a derived export; `.mmd` is the source of truth.
- **Traceability chain:** `RN → RF → UC → US → CA → TC`. Each layer references IDs from the previous layer.
- **Folder `07-despliegue/`** documents the operational deployment proposal, runbooks, provider comparison, and release/recovery policies. Keep it distinct from the conceptual deployment architecture view in `04-arquitectura/`.

## Folder structure

```
00-product/      → vision, scope, KPIs (entry: 00-product-vision.md)
01-requerimientos/ → RF, RNF, RN, UC, US, CA, traceability matrix (entry: srs.md)
02-analisis/     → domain model, processes, risks, open decisions (entry: analisis-del-sistema.md)
03-ui-ux/        → personas, flows, design system, state machines (entry: ux-ui-specification.md)
04-arquitectura/ → C4, specialized views, ADRs (entry: architecture-overview.md)
05-base-datos/   → schema, dictionary, ERDs by context (entry: schema.md)
06-api/          → OpenAPI contract, endpoint guides, events (entry: openapi.yaml)
07-despliegue/   → deployment target, provider comparison, release and operations guide (entry: README.md)
08-pruebas/      → test strategy, pyramid, CA↔TC mapping (entry: test-strategy.md)
```

Read in numeric order; each folder consumes artifacts from the previous.

## Critical areas (high-risk zones)

Changes to these must propagate through: analysis → ADR → schema → API → tests.

1. **Telemetría** — smartphone GPS as MVP source (ADR-011), imperfect data, background transmission
2. **Kilometraje** — transversal data connecting telemetría, mantenimiento, finanzas
3. **Finanzas / imputación** — reproducible and auditable margin per trip

## Current state

- Version 2.4.0 of the documentation set (see `CHANGELOG.md`)
- Several folders marked "en reestructuración" (01, 02, 03, 05, 06, 08)
- ADR-011 (smartphone as telemetry source), client integration (DA-012), and 30-second nominal frequency (DA-004) are decided; physical field validation remains pending

## When editing

1. Check `glossary.md` for canonical terms before writing.
2. If adding a new term, commit glossary change separately first, then propagate.
3. Update `CHANGELOG.md` for any meaningful content change.
4. For architecture changes, check ADRs in `04-arquitectura/05-decisiones/` first.
5. Maintain traceability: if you add an RF, reference the RN it traces to.
