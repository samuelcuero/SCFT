# Análisis del SCTF

## Proposito

Esta carpeta transforma los requerimientos en una representacion coherente del
dominio del negocio: entidades, procesos, flujos de informacion, riesgos,
restricciones y decisiones abiertas que condicionan la arquitectura.

## Estructura

| Documento | Contenido |
|---|---|
| [analisis-del-sistema.md](analisis-del-sistema.md) | Contexto, limites, dominio, entidades, consistencia, conclusiones |
| [domain-model.md](domain-model.md) | Modelo de dominio: entidades, agregados, Bounded Contexts y ownership |
| [procesos-de-negocio.md](procesos-de-negocio.md) | Macroproceso y procesos operativos/financieros |
| [riesgos.md](riesgos.md) | Riesgos R-001..012 con mitigaciones |
| [decisiones-pendientes.md](decisiones-pendientes.md) | Decisiones abiertas DA-001..009 que afectan la arquitectura |
| `diagramas/` | Diagramas Mermaid de contexto y flujos macro |

## Entradas y salidas

| Tipo | Documento |
|---|---|
| Entradas | `01-requerimientos/`, vision de producto |
| Salidas | `03-ui-ux/`, `04-arquitectura/`, `05-base-datos/`, `06-api/` |

## Convenciones

- Los riesgos se identifican como `R-001..R-012`; las decisiones abiertas como `DA-001..DA-009`, `RES-001..011` y `SUP-001..006`.
- Los tres dominios tecnicamente criticos son **Telemetria**, **Kilometraje** y **Finanzas**; reciben el mayor detalle.
- Resulta prioritario cerrar las decisiones abiertas `DA` antes del diseno definitivo, ya que condicionan la arquitectura.
