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

## Checklist de implementación

- [x] Tabla `cierres_financieros` en migración BD (Fase 5, schema.md §3.3).
- [x] Tabla `reaperturas_autorizadas` en migración BD (Fase 5, schema.md §3.3).
- [x] Endpoints `POST /api/v1/viajes/{id}/cerrar-financieramente` y `POST /api/v1/viajes/{id}/reabrir-financieramente` documentados en `openapi.yaml`.
- [x] Middleware de bloqueo en endpoints financieros si `cierre_financiero` not null (respuesta 409).
- [x] Eventos `finanzas.cierre_financiero` y `finanzas.reapertura_autorizada` en `contratos-eventos.md`.
- [x] Tests: CA-029 (cierre → TC-UNIT-023, TC-INT-029), CA-030 (recálculo post-modificación autorizada → TC-INT-030).