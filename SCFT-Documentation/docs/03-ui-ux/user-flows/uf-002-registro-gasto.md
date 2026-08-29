# UF-002 — Registrar Gasto de Viaje

> **Actor principal:** Operador (operador) — rol que absorbió funciones financieras; el Administrador (admin) también puede.
> **Precondiciones:** Viaje en estado `EN_CURSO` o `FINALIZADO` (según política)

## Flujo

1. **Inicio:** Usuario accede a *Detalle de Viaje* → sección **Gastos** → **[+ Gasto]**.
2. **Selección de categoría:** Elige de catálogo configurable:
   - `COMBUSTIBLE`, `PEAJES`, `VIATICOS`, `PARQUEADEROS` (u otros).
3. **Captura de datos:**
   - **Valor** (numérico, ≥ 0, RN-029).
   - **Fecha del gasto** (por defecto hoy, editable).
   - **Descripción** (opcional).
   - **Evidencia:** adjuntar foto del comprobante (cámara/galería).
4. **Validación y guardado:**
   - Sistema valida valor ≥ 0, categoría válida, viaje existe.
   - Si OK: guarda gasto → recalcula indicadores del viaje (RF-044) → muestra toast éxito.
   - Si error: muestra mensaje comprensible (RNF-035) + foco en campo.
5. **Resultado:** Gasto visible en lista del viaje con estado `REGISTRADO`.

## Excepciones

| Código | Causa | Acción UI |
|---|---|---|
| `RN_029_VALOR_NEGATIVO` | Valor < 0 | Error inline "El valor debe ser ≥ 0" |
| `RN_033_ESTADO_VIAJE` | Viaje `CANCELADO` o financieramente cerrado sin autorización | Deshabilitar botón + mensaje "No se pueden agregar gastos a este viaje" |
| `UPLOAD_FAILED` | Fallo subida evidencia | Reintento automático + opción manual |

## Pantallas involucradas

- `Operaciones > Detalle de Viaje > Gastos` (lista + botón nuevo)
- `Modal/Page: Nuevo Gasto` (pasos 2–3)
- `Dashboard > Finanzas` (refresco de indicadores)

---

## Trazabilidad

- **Requisitos:** RF-028..033, RF-044, RN-025, RN-029
- **Criterios:** CA-010, CA-011
- **UC:** UC-007
- **US:** US-015