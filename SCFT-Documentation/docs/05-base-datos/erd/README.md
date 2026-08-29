# Diagramas ERD por Bounded Context — SCTF

> **Fase:** 05. Base de Datos
> **Versión:** 1.0
> **Entradas:** `schema.md`, `diccionario-datos.md`, `domain-model.md`

---

## Diagramas

Cada Bounded Context tiene su propio diagrama ERD en formato Mermaid:

| # | Bounded Context | Archivo | Entidades |
|---|---|---|---|
| 1 | Identidad y Acceso | [01-identidad-acceso.mmd](01-identidad-acceso.mmd) | usuarios, roles, permisos, usuario_rol, rol_permiso |
| 2 | Operación Logística | [02-operacion-logistica.mmd](02-operacion-logistica.mmd) | vehiculos, conductores, viajes |
| 3 | Finanzas | [03-finanzas.mmd](03-finanzas.mmd) | categorias_gasto, gastos, gastos_fijos, reglas_imputacion, imputaciones, indicadores_viaje, cierres_financieros |
| 4 | Telemetría | [04-telemetria.mmd](04-telemetria.mmd) | dispositivos, mensajes_telemetria, posiciones, eventos_telemetria |
| 5 | Mantenimiento | [05-mantenimiento.mmd](05-mantenimiento.mmd) | planes_mantenimiento, mantenimientos, alertas |
| 6 | Auditoría y Configuración | [06-auditoria-config.mmd](06-auditoria-config.mmd) | auditoria, configuracion |

---

## Diagrama ER Global

El diagrama completo que muestra todas las relaciones entre Bounded Contexts se
encuentra en `schema.md` §2.

---

## Convenciones

- Los diagramas usan formato Mermaid (`erDiagram`).
- Cada diagrama es independiente (no incluye relaciones cross-context).
- Las relaciones cross-context se documentan en `domain-model.md` §5.