# ADR-002 — Imputación de gastos fijos a viajes

- **ID:** ADR-002
- **Fecha:** 2026-08-24
- **Estado:** 🔶 Parcial: motor configurable = Propuesta; método por defecto = Pendiente (DA-003)
- **Contexto de origen:** R-005/R-006, RF-034…038, RN-030…033

## Contexto

El margen neto por viaje exige atribuir gastos fijos (seguros, impuestos, depreciación) a cada viaje. Sin regla explícita el margen no es comparable ni reproducible (R-006). El método definitivo es una decisión de negocio aún abierta (DA-003).

## Decisión propuesta

1. **Motor de imputación configurable y versionado** (aceptable independientemente del método): las reglas viven en `reglas_imputacion` con `metodo + parametros + version`; cada imputación persiste la regla y versión usadas junto al detalle de cálculo en JSONB.
2. **Anti-doble-imputación estructural:** clave única `(gasto_fijo_id, viaje_id, periodo, regla_id)` — RN-033 se garantiza en BD, no por disciplina.
3. **Ejecución:** job periódico + recálculo on-demand cuando cambian insumos (RF-044).
4. **Método por defecto sugerido para V1:** proporcional por **kilometraje del viaje sobre km total del periodo** (el más defendible operativamente); sujeto a validación del negocio.

## Alternativas descartadas como únicas

Método fijo hardcodeado: rompe RN-030/032 y congela una decisión abierta.

## Consecuencias

- Cambiar política = nueva versión de regla activada; historia financiera intacta.
- Pruebas unitarias obligatorias por método implementado (test-strategy §3.1).
- Cierre DA-003 solo cambia un registro de configuración, no código.
