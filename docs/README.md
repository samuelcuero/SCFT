# Documentación del SCTF

> Consulte [Estado de implementación](implementation-status.md) antes de interpretar una capacidad documentada como software terminado.

**Sistema de Control y Telemetría de Flotas (SCTF)** — plataforma de gestión logística e IoT que unifica monitoreo GPS, control financiero por viaje y mantenimiento preventivo.

> **Versión del conjunto documental:** 2.4.0 (ver [CHANGELOG.md](CHANGELOG.md))
> **Fuente única de verdad de términos:** [glossary.md](glossary.md) — obligatoria antes de escribir o modificar cualquier documento.

> **Nota — Fuente de telemetría (ADR-011 aprobada):** el MVP usa el GPS/GNSS
> del smartphone del conductor como fuente de telemetría, con transmisión
> automática en segundo plano. La frecuencia nominal es **30 s** (DA-004 resuelta)
> y el cliente de producción es la **SCTF Mobile Tracking App** (React Native +
> Traccar Client SDK, DA-012 resuelta). **VT-TELE-001 sigue pendiente de
> evidencia física.** No se despliega Traccar Server: la app transmite al
> adaptador `GET /api/v1/telemetry/osmand`.

---

## 1. Cómo navegar

La documentación sigue el ciclo de vida del producto. Léala en orden numérico; cada carpeta consume los artefactos de la anterior y alimenta a la siguiente:

```
00-product ──▶ 01-requerimientos ──▶ 02-analisis ──▶ 03-ui-ux
                                                        │
                                                        ▼
08-pruebas ◀── 07-despliegue ◀── 06-api ◀── 05-base-datos ◀── 04-arquitectura
```

| Carpeta | Contenido | Entrada principal | Estado |
|---|---|---|---|
| `00-product/` | Visión, problema, alcance MVP, KPIs | `00-product-vision.md` | 🟢 |
| `01-requerimientos/` | RF, RNF, RN, UC, US, CA y matriz de trazabilidad | `srs.md` | 🟡 en reestructuración |
| `02-analisis/` | Dominio, procesos, riesgos, decisiones abiertas | `analisis-del-sistema.md` | 🟡 en reestructuración |
| `03-ui-ux/` | Personas, flujos, design system, máquinas de estado, **app móvil de rastreo** | `ux-ui-specification.md` | 🟡 en reestructuración |
| `04-arquitectura/` | C4 (contexto→componentes), vistas especializadas, ADRs | `architecture-overview.md` | 🟢 |
| `05-base-datos/` | Estrategia, diccionario, ERDs por contexto, **TimescaleDB hypertables** | `schema.md` | 🟡 en reestructuración |
| `06-api/` | Contrato OpenAPI v1.1, guías de endpoints, eventos | `openapi.yaml` | 🟡 en reestructuración |
| `07-despliegue/` | Topología recomendada, ambientes, secretos, releases, recuperación y evaluación de proveedores | `README.md` | 🔶 propuesta; no desplegada |
| `08-pruebas/` | Estrategia, pirámide, mapeo CA↔TC, **evidencia VT-TELE-001** | `test-strategy.md` | 🟡 en reestructuración |
| `assets/` | Diagramas e imágenes compartidas | — | 🟢 |

---

## 2. Lecturas rápidas según tu rol

- **Producto / negocio:** `00-product/00-product-vision.md` → `00-product/scope-mvp.md` → riesgos críticos en `02-analisis/riesgos.md`.
- **Desarrollo:** `04-arquitectura/architecture-overview.md` → ADRs en `04-arquitectura/05-decisiones/` → `05-base-datos/schema.md` → `06-api/openapi.yaml`.
- **QA:** `08-pruebas/test-strategy.md` → mapeo CA↔TC.
- **Despliegue/operación:** `07-despliegue/README.md` → `07-despliegue/comparativa-proveedores.md` → [ADR-012](04-arquitectura/05-decisiones/ADR-012-despliegue-administrado.md).
- **Onboarding de términos:** `glossary.md` completo (15 min).

---

## 3. Convenciones del conjunto

1. **Glosario congelado:** los estados (`PROGRAMADO`, `EN_RUTA`, …), roles y clasificaciones definidos en [glossary.md](glossary.md) no pueden variar entre documentos. Las decisiones de terminología llevan ID `D-Txx`.
2. **ADRs inmutables:** el ID de un ADR nunca se renombra ni renumera; decisiones nuevas toman el siguiente número libre. Toda decisión crítica vive en `04-arquitectura/05-decisiones/`.
3. **Diagramas versionables:** preferencia por Mermaid (`.mmd` o bloque embebido). Los PNG son exportaciones derivadas; el `.mmd` es la fuente.
4. **Trazabilidad:** cadena canónica `RN → RF → UC → US → CA → TC`. Cada capa referencia IDs de la capa anterior.
5. **Un documento principal por carpeta** actúa como punto de entrada; los README de carpeta explican alcance y consumidores.
6. **Idioma:** contenido en español; identificadores técnicos (código, esquema, API) en inglés/español técnico según convención de cada capa (ver glosario §1).

---

## 4. Áreas críticas del sistema

El análisis identificó tres áreas que concentran el riesgo técnico y reciben el mayor detalle documental:

1. **Telemetría** — alta frecuencia, datos imperfectos, fuente móvil (smartphone — ADR-011: batería, segundo plano, huecos) y heterogeneidad de fabricantes (R-002..004, R-007, R-013..021).
2. **Kilometraje** — dato transversal que conecta telemetría, mantenimiento y finanzas (R-001, DA-001/002).
3. **Finanzas / imputación** — margen por viaje reproducible y auditable (R-005/006/008, DA-003/008/009).

Cualquier cambio en estas zonas debe reflejarse en cadena: análisis → ADR → schema → API → pruebas.

---

## 5. Mantenimiento

- Todo cambio relevante de contenido se registra en [CHANGELOG.md](CHANGELOG.md).
- Los términos nuevos se agregan primero al glosario (commit propio), luego al resto de documentos.
- Estructura objetivo del árbol y estado de migración: ver CHANGELOG §[Reestructuración].
