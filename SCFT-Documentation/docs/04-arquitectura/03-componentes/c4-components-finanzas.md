# c4-components-finanzas.md — C4 Nivel 3: Contexto Financiero

> Módulo `finanzas/`. Fuente: `diagramas/finanzas.mmd`. Almacenamiento: `schema.md` §3.3. Decisión de método: ADR-002.

---

## Componentes

| Componente | Responsabilidad | Reglas/Refs |
|------------|-----------------|-------------|
| **GestorIngresos** | Registro/modificación del flete bruto antes del cierre definitivo; consulta por viaje y periodo | RF-025…027, RN-024 |
| **GestorGastosVariables** | Registro por categoría (combustible, peajes, viáticos, parqueaderos), evidencia, anulación auditable en vez de borrado | RF-028…033, RN-025…029 |
| **GestorGastosFijos** | Altas con monto, periodicidad y vigencia; asociación a vehículo o flota general | RF-034…036, RN-031 |
| **CatalogoReglasImputacion** | Reglas versionadas (KM/TIEMPO/N_VIAJES/UTILIZACION/PORCENTAJE); activar una versión por gasto | RN-030/032; método pendiente DA-003 |
| **MotorImputacion** | Job periódico + recálculo on-demand; genera `imputaciones` append-only con detalle JSONB reconstruible; clave única anti-doble-imputación | RF-037, RN-033 |
| **MotorRentabilidad** | Único lugar del sistema con fórmulas: costo total, margen neto, costo/ingreso por km, margen % | RF-039…043, RN-034…037 |
| **ProyectorIndicadores** | Materializa `indicadores_viaje`; marca `datosIncompletos` cuando falta km válido; recalcula ante cambios de insumos | RF-044, criterio de consistencia general |

## Invariantes de diseño

1. **Reconstruibilidad:** todo indicador se puede recalcular desde ingresos + gastos + imputaciones persistidas (RNF-018). La materialización es una caché, nunca la fuente.
2. **Versionado de reglas:** una imputación guarda regla+versión usadas; cambiar la política no reescribe historia (R-005/R-006).
3. **Cierre financiero:** estado separado del cierre operativo; modificaciones posteriores requieren autorización, trazan auditoría y disparan recálculo (RN-054…056; DA-008/009 resueltas con ADR-010).

## Riesgos cubiertos

R-005 (fórmulas centralizadas + pruebas unitarias §3.1 de test-strategy), R-006 (reglas explícitas versionadas), R-008 (transacciones ACID + imputaciones append-only).
