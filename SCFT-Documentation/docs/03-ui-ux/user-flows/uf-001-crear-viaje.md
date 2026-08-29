# UF-001 — Crear y Despachar Viaje (Happy Path)

> **Estados canónicos:** `PROGRAMADO` → `EN_CURSO` (ver `estados-vehiculo-viaje.md`)
> **Actor principal:** Operador de Despacho / Admin Flota
> **Precondiciones:** Vehículo `DISPONIBLE`; Conductor `APTOS` (habilitado + sin viaje activo)

## Flujo

1. **Inicio:** Usuario accede a *Operaciones* → pulsa **[+ Nuevo Viaje]**.
2. **Datos del viaje:** Ingresa **Origen**, **Destino**, **Fecha/Hora prometida**,
   **Valor bruto del flete**.
3. **Asignación de recursos:** Sistema filtra y muestra **solo**:
   - Vehículos en estado `DISPONIBLE` (sin restricciones operativas, RN-013).
   - Conductores `ACTIVO` + sin viaje activo (según configuración, RN-015).
   Usuario selecciona uno de cada.
4. **Validaciones automáticas (transparentes):**
   - Licencia del conductor vigente (si configurado).
   - SOAT/seguro del vehículo vigente (si configurado).
   > **Nota V1:** Estos campos no son entidades obligatorias en V1; la validación
   > se activa solo si existen en catálogo de configuración.
5. **Confirmación:** Usuario pulsa **[Confirmar y Despachar]**.
6. **Resultado:**
   - Viaje creado en estado `PROGRAMADO`.
   - Asociaciones viaje-vehículo-conductor registradas.
   - Auditoría: usuario, timestamp, operación `CREAR_VIAJE`.
   - Notificación al Conductor (si canal habilitado).
   - Mapa centra el vehículo seleccionado.

## Excepciones

| Código | Causa | Acción UI |
|---|---|---|
| `RN_010_VEHICULO_EN_MANTENIMIENTO` | Vehículo no `DISPONIBLE` | Inhabilitado en selector + tooltip explicativo |
| `RN_015_CONDUCTOR_CON_VIAJE_ACTIVO` | Conductor ya en viaje | Inhabilitado en selector |
| `RN_023_VIAJE_ACTIVO` | Vehículo ya con viaje activo | Inhabilitado en selector |
| `VALIDATION_ERROR` | Campos obligatorios faltantes | Inline error + foco en primer campo |

## Pantallas involucradas

- `Operaciones > Tablero de Despacho` (lista + botón nuevo)
- `Modal/Page: Nuevo Viaje` (pasos 2–4)
- `Dashboard > Mapa` (centrado post-confirmación)

---

## Trazabilidad

- **Requisitos:** RF-019..021, RF-025, RN-010..013, RN-015, RN-019, RN-023
- **Criterios:** CA-006, CA-007, CA-008
- **UC:** UC-004, UC-005
- **US:** US-010, US-011