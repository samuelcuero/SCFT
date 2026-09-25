# 04. Arquitectura — SCTF

> Índice, propósito, alcance y convenciones de la documentación arquitectónica.
> Visión ejecutiva rápida: [`architecture-overview.md`](architecture-overview.md)

---

## 1. Propósito y alcance

Transformar los requisitos (`SRS.md`) y el análisis (`domain-model.md`) en decisiones técnicas verificables: estilo, contenedores, componentes, vistas especializadas, decisiones registradas (ADR), atributos de calidad y restricciones. No incluye diseño de UI (fase 03), modelo físico detallado (fase 05) ni contratos API (fase 06): aquí solo se fijan las bases que esas fases concretan.

## 2. Mapa de documentos

| Ruta | Contenido |
|------|-----------|
| `architecture-overview.md` | Estilo (monolito modular + capas + MVC), principios, módulos, dependencias |
| `01-contexto/c4-context.md` | C4 Nivel 1 — actores, sistemas externos, límites |
| `02-contenedores/c4-containers.md` | C4 Nivel 2 — SPA, API, Ingest, cola, workers, BD, cache |
| `03-componentes/c4-components-*.md` | C4 Nivel 3 por contexto: operación · finanzas · telemetría · mantenimiento |
| `04-vistas-especializadas/telemetria-architecture.md` | Pipeline IoT completo (área crítica #1) |
| `04-vistas-especializadas/data-architecture.md` | Zonas de datos, consistencia, retención, backups |
| `04-vistas-especializadas/security-architecture.md` | AuthN/AuthZ, RBAC + delegación RN-005, auditoría |
| `04-vistas-especializadas/integration-architecture.md` | GPS/GPRS, mapas, correo, futuras integraciones |
| `04-vistas-especializadas/deployment-architecture.md` | Vista lógica conceptual de despliegue; supuestos históricos, ver actualización operativa en [`07-despliegue/`](../07-despliegue/README.md) |
| `05-decisiones/ADR-*.md` | Registros de decisiones (ver índice abajo) |
| `06-calidad-y-restricciones/quality-attributes.md` | Atributos de calidad como escenarios |
| `06-calidad-y-restricciones/constraints.md` | Restricciones técnicas/negocio/equipo/capacidad |
| `anexos/README.md` | Plantillas, glosario, generación de diagramas |

## 3. Índice de ADRs

| ID | Decisión | Estado |
|----|----------|--------|
| [ADR-001](05-decisiones/ADR-001-fuente-kilometraje.md) | Fuente oficial del kilometraje | 🔶 Pendiente (DA-001/002) |
| [ADR-002](05-decisiones/ADR-002-imputacion-gastos-fijos.md) | Imputación de gastos fijos | 🔶 Parcial (método = DA-003) |
| [ADR-003](05-decisiones/ADR-003-almacenamiento-telemetria.md) | Almacenamiento telemetría | 🔶 Propuesta |
| [ADR-004](05-decisiones/ADR-004-estilo-arquitectura.md) | Estilo arquitectónico | 🔶 Propuesta |
| [ADR-005](05-decisiones/ADR-005-protocolo-gps.md) | Protocolo GPS V1 | 🔶 Propuesta |
| [ADR-006](05-decisiones/ADR-006-autenticacion-rbac.md) | Autenticación y RBAC | 🔶 Propuesta |
| [ADR-007](05-decisiones/ADR-007-migraciones-versionadas.md) | Migraciones versionadas | 🔶 Propuesta |
| [ADR-008](05-decisiones/ADR-008-capacidad-inicial.md) | Capacidad inicial y dimensionamiento | 🔶 Propuesta |
| [ADR-009](05-decisiones/ADR-009-definicion-tiempo-real.md) | Definición cuantitativa de "tiempo real" | 🔶 Propuesta |
| [ADR-010](05-decisiones/ADR-010-cierre-financiero.md) | Cierre financiero y reapertura | ✅ Aceptada |
| [ADR-DB-001](05-decisiones/ADR-DB-001-estrategia-base-datos.md) | Estrategia de base de datos | 🔶 Propuesta |
| [ADR-011](05-decisiones/ADR-011-fuente-telemetria-movil.md) | Fuente de telemetría móvil (smartphone MVP) | ✅ Aceptada para MVP / 🔶 Validación de campo pendiente |
| [ADR-012](05-decisiones/ADR-012-despliegue-administrado.md) | Despliegue administrado para piloto y producción | 🔶 Propuesta recomendada; validación pendiente |

Pendientes principales: DA-003 (imputación), DA-005 (capacidad), DA-007 (retención) y la materialización de la cola de DA-010. ADR-012 registra la propuesta de despliegue; ver `docs/07-despliegue/` para el plan operativo.

## 4. Convenciones

1. **Trazabilidad:** todo elemento cita sus requisitos (`RF-xxx`, `RNF-xxx`, `RN-xxx`, riesgos `R-xxx`, decisiones abiertas `DA-xxx`) según `SRS.md` y `domain-model.md`.
2. **Diagramas:** fuente Mermaid `.mmd` junto a cada doc (`diagramas/`), incrustado inline; PNG exportable con mmdc — guía en `anexos/README.md`. El `.mmd` es la fuente única.
3. **ADRs:** numeración secuencial inmutable; estados ∈ {Propuesta, Aceptada, Pendiente, Sustituida por ADR-xxx}; una decisión nunca se borra, se sustituye.
4. **Versionado:** cada documento lleva cabecera Versión/Estado; cambios mayores incrementan versión y se resumen al final del archivo.
5. **Lenguaje:** español técnico; nombres de código en inglés.

## 5. Estado general del módulo

🔶 Borrador para validación. Decisiones abiertas/parciales restantes: DA-003 (imputación gastos fijos, ADR-002), DA-005 (capacidad, ADR-008), DA-007 (retención, ADR-003) y DA-010 (tecnología de cola). Resueltas en esta fase: DA-008/009 (ADR-010 aceptada). Detalle en ADR-001/002 y constraints §5.
