# ADR-010 — Cierre financiero y correcciones post-cierre

- **ID:** ADR-010
- **Fecha:** 2026-08-26 (Aceptada: 2026-08-29)
- **Estado:** ✅ Aceptada
- **Contexto de origen:** DA-008/009, RN-054/055/056, análisis §28, schema.md §6 (cierres_financieros)

> **Decisión oficial de arquitectura (ratificada 2026-08-29):**
> - **Cierre financiero siempre manual:** un viaje pasa a financieramente cerrado solo por acción explícita del operador (ROL `OPERADOR_DESPACHO` o `ADMIN_FLOTA`); no hay cierre automático por tiempo (rechazado en alternativas).
> - **Reapertura con ventana ilimitada:** las correcciones post-cierre no tienen plazo de caducidad; cualquier reapertura requiere autorización expresa y deja rastro completo en `cierres_financieros` / `reaperturas_autorizadas`.
> - **Condiciones de cierre (DA-008):** las cinco condiciones de la sección 2 se adoptan como reglas de negocio verificables (RN-054).
> - **Matriz de autorización post-cierre (DA-009):** se adopta la tabla de la sección 3 (doble aprobación para flete bruto, evidencia física para corrección de kilometraje).

## Contexto

El análisis distingue **cierre operativo** (viaje `FINALIZADO`, km final registrado)
de **cierre financiero** (bloqueo de modificaciones económicas). Actualmente no
existen reglas formales para:
1. Cuándo un viaje pasa de `FINALIZADO` a financieramente cerrado (DA-008).
2. Quié puede modificar fletes, gastos, imputaciones o kilometraje post-cierre y
   bajo qué auditoría (DA-009, RN-055/056).

## Decisión propuesta

### 1. Modelo de cierre financiero

- Campo `viajes.cierre_financiero TIMESTAMPTZ NULLABLE` (ya en `schema.md`).
- Nuevo tabla `cierres_financieros` (append-only) para trazabilidad de re-aperturas:
  ```sql
  cierres_financieros (
    id, viaje_id, usuario_id, accion ('CERRAR'|'REABRIR'|'MODIFICAR'),
    timestamp, justificacion, valores_anteriores JSONB, valores_nuevos JSONB
  )
  ```

### 2. Condiciones de cierre (DA-008)

Un viaje puede cerrarse financieramente **solo si** se cumplen **todas**:
- Estado del viaje = `FINALIZADO`.
- `km_final` ≥ `km_inicial` (validado).
- Ingreso (flete bruto) > 0 registrado.
- Gastos variables del viaje validados (estado `REGISTRADO`, no `ANULADO`).
- Imputaciones de gastos fijos del periodo ejecutadas (job periódico o on-demand).

### 3. Correcciones post-cierre (DA-009)

| Modificación | Autorización requerida | Trazabilidad |
|---|---|---|
| Flete bruto | `OPERADOR_DESPACHO` + `ADMIN_FLOTA` (doble aprobación) | `cierres_financieros` + auditoría |
| Gasto variable | `OPERADOR_DESPACHO` | `cierres_financieros` + auditoría |
| Imputación (re-ejecución) | `OPERADOR_DESPACHO` | `cierres_financieros` + auditoría |
| Kilometraje (corrección auditada) | `ADMIN_FLOTA` + evidencia física | `cierres_financieros` + auditoría |

Toda modificación post-cierre:
- Recalcula indicadores afectados (RF-044, RN-056).
- Genera entrada en `cierres_financieros` con `accion='MODIFICAR'`.
- Requiere justificación obligatoria + firma de autorizadores.

### 4. Efecto del cierre

- `viajes.cierre_financiero` = timestamp del cierre.
- Endpoints de modificación financiera (`PATCH /viajes/{id}/flete`,
  `PATCH /gastos/{id}`, `POST /imputaciones`) devuelven `409` si
  `cierre_financiero` no es NULL y el usuario no tiene rol autorizador.

## Consecuencias

- Cierre financiero es **explícito y auditable**, no implícito por tiempo.
- Re-aperturas son **excepcionales**, requieren doble aprobación y dejan rastro.
- `schema.md` §6 ya anticipa tabla `cierres_financieros` (DA-008/009).

## Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| Cierre automático tras N días | No garantiza completitud de datos; riesgo RN-037 |
| Solo auditoría, sin bloqueo | RN-055 exige impedimento de modificaciones "normales" |

---

### 5. Política de negocio del flete (Opción A)

- `viajes.flete_bruto` representa el ingreso contractual pactado del viaje y **no** genera una fila automática en `ingresos` al crear el viaje.
- La tabla `ingresos` registra movimientos adicionales (estadías, sobrecargos, otros).
- En el cálculo de resumen financiero:
  - `totalIngresos = fleteBase + SUM(ingresos WHERE estado = 'REGISTRADO')`
  - `fleteBase = fleteBruto` salvo que ya exista un ingreso registrado con concepto `FLETE` por el mismo valor exacto (evita doble conteo).
  - `margenNeto = totalIngresos - totalGastos`
- El MVP asume modelo **principal** (el 100 % del flete es ingreso de la empresa y el pago al conductor/propietario es costo).

## Checklist de implementación

- [x] Tabla `cierres_financieros` en migración BD (Fase 5, schema.md §3.3).
- [x] Tabla `reaperturas_autorizadas` en migración BD (Fase 5, schema.md §3.3).
- [x] Endpoints `POST /api/v1/finance/trips/:id/close` (upsert idempotente tras reapertura) y `POST /api/v1/finance/trips/:id/reopen` implementados en `FinanceController`/`FinanceService`.
- [x] Bloqueo `409 Conflict` en `createExpense` y `createIncome` si `viaje.cierre_financiero` no es NULL.
- [x] Política de flete Opción A (`fleteBruto` + ingresos extras sin doble conteo) en `getTripFinancials`.
- [x] Pruebas unitarias en `finance.service.spec.ts` y de integración en `api.e2e-spec.ts`.
- [ ] Matriz de doble aprobación por rol RBAC (Pendiente de Sprint 3–4: Auth/RBAC).
- [ ] Publicación de eventos `finanzas.cierre_financiero` y `finanzas.reapertura_autorizada` (Pendiente de Sprint 3–4: bus de eventos).