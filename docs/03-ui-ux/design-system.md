# Design System — SCTF

**Versión:** 1.0 (alineado a `ux_ui_spec.tex` v1.2 + `glossary.md`)

---

## 1. Paleta de Colores — Tokens Semánticos

| Token | Hex | Uso | Contraste AA (sobre `bg-neutral`) |
|---|---|---|---|
| `color/primary-slate` | #1E3A8A | Headers, botones primarios, navegación | ✅ |
| `color/secondary-blue` | #3B82F6 | Elementos activos, puntos mapa en tránsito | ✅ |
| `color/bg-neutral` | #F8FAFC | Fondo general web | — |
| `color/status-success` | #10B981 | `DISPONIBLE`, `FINALIZADO` | ✅ |
| `color/status-warning` | #F59E0B | `EN_MANTENIMIENTO` (próximo), demora leve | ✅ |
| `color/status-danger` | #EF4444 | `EN_RUTA` (alerta), `FUERA_SERVICIO`, crítico | ✅ |
| `color/status-offline` | #6B7280 | `SIN_COMUNICACION`, inactivo | ✅ |

> **Tokens Figma:** Nombrados exactamente como arriba (`color/primary-slate`, etc.).

---

## 2. Regla de Redundancia Visual (Obligatoria — WCAG AA)

**Ningún estado operativo se representa solo con color.** Todo `StatusBadge` /
indicador de estado **debe** incluir los tres elementos:

1. **Color** de fondo/borde semántico (token arriba).
2. **Ícono característico**:
   - `DISPONIBLE` / `FINALIZADO` → ✓ (check)
   - `EN_RUTA` → 🚛 / ▲ (triángulo play)
   - `EN_MANTENIMIENTO` → 🔧 (llave inglesa)
   - `FUERA_SERVICIO` → ⛔ / 🚫
   - `PROGRAMADO` → 📋 / ⏰
   - `EN_CURSO` → ▶ / 🔄
   - `CANCELADO` → ✕
   - `PENDIENTE` (alerta) → ⚠ / 🔔
   - `ATENDIDA` → ✓
   - `DESCARTADA` → 🗑 / ⊘
   - `SIN_COMUNICACION` → 📡 / 📴
3. **Texto explícito en MAYÚSCULAS** dentro del badge:
   - `[✓ DISPONIBLE]`, `[▶ EN_RUTA]`, `[🔧 EN_MANTENIMIENTO]`,
   - `[⛔ FUERA_SERVICIO]`, `[📋 PROGRAMADO]`, `[▶ EN_CURSO]`,
   - `[✕ CANCELADO]`, `[⚠ PENDIENTE]`, `[✓ ATENDIDA]`, `[🗑 DESCARTADA]`,
   - `[📴 SIN_COMUNICACION]`

---

## 3. Tipografía

| Uso | Fuente | Tamaño | Peso |
|---|---|---|---|
| Header principal | Inter / system-ui | 24px | 700 |
| Header sección | Inter / system-ui | 18px | 600 |
| Body text | Inter / system-ui | 14px | 400 |
| Caption / helper | Inter / system-ui | 12px | 400 |
| Código / mono | JetBrains Mono / Fira Code | 13px | 400 |

---

## 4. Espaciado — Escala base 4px

| Token | Valor | Uso |
|---|---|---|
| `space/1` | 4px | Gap interno componentes |
| `space/2` | 8px | Gap entre elementos relacionados |
| `space/3` | 12px | Padding tarjetas |
| `space/4` | 16px | Padding páginas, gap secciones |
| `space/5` | 24px | Gap entre secciones mayores |
| `space/6` | 32px | Hero / áreas grandes |

---

## 5. Bordes y Radio

| Token | Valor |
|---|---|
| `radius/sm` | 4px (inputs, badges) |
| `radius/md` | 8px (tarjetas, botones) |
| `radius/lg` | 12px (modales, drawers) |
| `radius/full` | 9999px (pills, avatars) |

---

## 6. Sombras (Elevation)

| Nivel | Box-shadow | Uso |
|---|---|---|
| `elevation/1` | `0 1px 2px rgba(0,0,0,0.05)` | Tarjetas reposo |
| `elevation/2` | `0 4px 6px rgba(0,0,0,0.07)` | Tarjetas hover, dropdowns |
| `elevation/3` | `0 10px 15px rgba(0,0,0,0.1)` | Modales, drawers |
| `elevation/4` | `0 20px 25px rgba(0,0,0,0.15)` | Toasts, overlays críticos |

---

## 7. Estados Interactivos de Componentes (Variants Figma)

Cada componente (Botón, Input, Fila Tabla, Card, Badge) define variants:

| Estado | Descripción | Cambios visuales |
|---|---|---|
| `Default` | Reposo | Colores base, `elevation/1` |
| `Hover` | Puntero posado | `elevation/2`, ligero `transform: translateY(-1px)` |
| `Focus` | Foco teclado | **Anillo azul 2px** (`color/secondary-blue`), `outline: none` |
| `Active` | Clic sostenido | `transform: scale(0.98)`, `elevation/1` |
| `Disabled` | Sin interacción | Opacidad 45%, cursor `not-allowed`, sin eventos |
| `Loading` | Procesando | Spinner vectorial / skeleton loading |
| `Error` | Validación fallida | Borde `color/status-danger`, mensaje helper visible |
| `Empty State` | Sin datos | Ilustración neutra + mensaje explicativo + botón acción principal |

---

## 8. Iconografía

- **Set:** Lucide / Heroicons (outline) — consistencia de trazo 2px.
- **Tamaños:** 16px (inline), 20px (botones), 24px (headers), 32px (empty states).
- **Estados:** `default`, `hover` (color primary), `disabled` (color muted).

---

## 9. Accesibilidad (WCAG 2.1 AA)

- **Contraste:** Todos los pares texto/fondo ≥ 4.5:1 (normal) / 3:1 (large).
- **Teclado:** `Tab`/`Shift+Tab` navegación completa; `Enter`/`Space` activan;
  `Esc` cierra modales/drawers; foco visible siempre (anillo azul).
- **ARIA:** `aria-label` obligatorio en botones solo-ícono, controles mapa,
  `role="status"` en toasts, `aria-live="polite"` en notificaciones.
- **Reducir movimiento:** Respetar `prefers-reduced-motion` (desactivar animaciones).

---

## 10. Responsive Breakpoints

| Breakpoint | Rango | Target |
|---|---|---|
| `mobile` | `< 768px` | Vista simplificada para operador en campo (no es rol de conductor; el conductor es entidad de dominio) |
| `tablet` | `768–1023px` | Inspección patio/taller (opcional) |
| `desktop` | `≥ 1024px` | Torre Control, Finanzas, Mantenimiento Admin |

> **V1:** Web responsive. PWA offline = decisión pendiente (DA).

---

## 11. Referencia a Máquinas de Estado

Los tokens de color `status-*` mapean 1:1 a los estados definidos en
`estados-vehiculo-viaje.md` (SSOT). Cualquier cambio de estado requiere
actualización simultánea en ambos documentos.

| Estado | Token | Ícono | Texto badge |
|---|---|---|---|
| `DISPONIBLE` | `status-success` | ✓ | `[✓ DISPONIBLE]` |
| `EN_RUTA` | `status-danger` | ▶ | `[▶ EN_RUTA]` |
| `EN_MANTENIMIENTO` | `status-warning` | 🔧 | `[🔧 EN_MANTENIMIENTO]` |
| `FUERA_SERVICIO` | `status-danger` | ⛔ | `[⛔ FUERA_SERVICIO]` |
| `PROGRAMADO` | `status-warning` | 📋 | `[📋 PROGRAMADO]` |
| `EN_CURSO` | `status-danger` | ▶ | `[▶ EN_CURSO]` |
| `FINALIZADO` | `status-success` | ✓ | `[✓ FINALIZADO]` |
| `CANCELADO` | `status-offline` | ✕ | `[✕ CANCELADO]` |
| `PENDIENTE` (alerta) | `status-warning` | ⚠ | `[⚠ PENDIENTE]` |
| `ATENDIDA` | `status-success` | ✓ | `[✓ ATENDIDA]` |
| `DESCARTADA` | `status-offline` | 🗑 | `[🗑 DESCARTADA]` |
| `SIN_COMUNICACION` | `status-offline` | 📴 | `[📴 SIN_COMUNICACION]` |
| `ONLINE` (dispositivo) | `status-success` | 📶 | `[📶 EN LÍNEA]` |
| `SILENCIO_RECIENTE` (dispositivo) | `status-warning` | 📡 | `[📡 SILENCIO RECIENTE]` |
| `OFFLINE` (dispositivo) | `status-offline` | 📴 | `[📴 SIN COMUNICACIÓN]` |

> **Estados de comunicación del dispositivo** (§4-bis de `estados-vehiculo-viaje.md`,
> ADR-011 aprobada): derivados de `last_seen_at` con frecuencia nominal 30 s —
> no son columnas de BD.

### 11.1 Indicador de batería del dispositivo (móvil — ADR-011)

| Nivel | Token | Ícono | Texto |
|---|---|---|---|
| ≥ 30 % | `status-success` | 🔋 | `Batería NN %` |
| 10–29 % | `status-warning` | 🪫 | `Batería baja (NN %)` |
| < 10 % | `status-danger` | 🪫 | `Batería crítica (NN %)` |

> Visibilidad: tarjetas de flota, ficha de vehículo, pantalla 3.3 Dispositivos.
> Redundancia visual aplicada (color + ícono + texto). Indicador de R-013.