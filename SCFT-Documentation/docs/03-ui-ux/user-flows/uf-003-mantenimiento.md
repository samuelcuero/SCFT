# UF-003 — Registrar Mantenimiento Realizado (Delegación RN-005)

> **Escenario:** Empresa **sin** rol Mecánico activado → Admin Flota asume.
> **Estados canónicos:** `EN_MANTENIMIENTO` → `DISPONIBLE`
> **Actor principal:** Administrador de Flota (absorbe rol Mecánico, RN-005)

## Flujo

1. **Inicio:** Admin Flota recibe alerta `MANT_PROXIMO` o `MANT_VENCIDA`
   en *Centro de Alertas* o *Dashboard > Mantenimiento*.
2. **Acceso a ficha:** Pulsa sobre el vehículo → **[Registrar Mantenimiento Realizado]**.
3. **Formulario simplificado:**
   - **Fecha** (por defecto hoy).
   - **Taller Externo / Responsable** (texto libre).
   - **Kilometraje al momento** (numérico, ≥ km actual del vehículo).
   - **Costo** (opcional, para trazabilidad de costos de mantenimiento).
   - **Evidencia:** adjuntar factura/comprobante (foto/PDF).
   - **Observaciones** (opcional).
4. **Confirmación:** Pulsa **[Guardar y Habilitar Vehículo]**.
5. **Resultado automático:**
   - Registro de mantenimiento creado (historial inmutable, RN-050).
   - Vehículo: estado `EN_MANTENIMIENTO` → `DISPONIBLE`.
   - Plan asociado: actualiza `proximo_vencimiento_km` / `proximo_vencimiento_fecha`.
   - Alerta asociada: `PENDIENTE` → `ATENDIDA` (conserva historial, RN-053).
   - Auditoría completa: usuario, timestamp, operación `REGISTRAR_MANTENIMIENTO`.
6. **Feedback:** Toast "Mantenimiento registrado. Vehículo habilitado."

## Variante: Con rol Mecánico activo

Si la empresa tiene `MECANICO_TALLER` habilitado:
- El flujo lo ejecuta el Mecánico (Persona 5).
- Admin Flota solo visualiza/autoriza si configurado.
- Misma transición de estados y auditoría.

## Excepciones

| Código | Causa | Acción UI |
|---|---|---|
| `KM_MENOR_ACTUAL` | Km ingresado < `odometro_actual_km` | Error "El kilometraje debe ser ≥ al actual" |
| `NO_ALERTA_ASOCIADA` | No hay alerta pendiente para ese plan | Permitir igualmente (mantenimiento adelantado) |
| `PERMISSION_DENIED` | Usuario sin permiso de mantenimiento | Ocultar botón + mensaje 403 |

## Pantallas involucradas

- `Dashboard > Centro de Alertas` / `Mantenimiento > Planes`
- `Vehículo > Ficha > Mantenimiento`
- `Modal/Page: Registrar Mantenimiento Realizado`

---

## Trazabilidad

- **Requisitos:** RF-061..068, RN-005, RN-045..050, RN-053
- **Criterios:** CA-020..024
- **UC:** UC-012
- **US:** US-026..029