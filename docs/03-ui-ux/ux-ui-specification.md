# Especificación Oficial de Diseño UX/UI — SCTF

**Versión:** 2.0 (reconciliada)  
**Estado:** Finalizado (v2.0)  
**Baseline:** `ux_ui_spec.tex` v1.2 + `glossary.md` + `01-requerimientos/` + `estados-vehiculo-viaje.md`

---

## 1. Estrategia UX e Hipótesis de Usabilidad

### Hipótesis y objetivos (validables con usuarios reales)

| ID | Hipótesis | Métrica objetivo |
|---|---|---|
| H-01 | Tiempo de Despacho | Crear y asignar viaje completo ≤ 2 min (promedio) |
| H-02 | Detección de Incidentes Críticos | Identificar y responder a alerta crítica ≤ 5 s tras emisión |
| H-03 | Registro Móvil de Gastos | Registrar vale + foto ≤ 45 s desde interfaz móvil |
| H-04 | Carga Cognitiva | Reducir errores de asignación vía validación automática (bloqueo visual de vehículos no `DISPONIBLE` / conductores no `APTOS`) |
| H-05 | Adaptabilidad Organizacional | Admin Flota gestiona mantenimientos sin fricción cuando no existe rol Mecánico (RN-005) |

> **Nota:** H-02 menciona "exceso de velocidad, pánico" — estos tipos de alerta
> están **fuera de alcance V1** (ver D-T04). El objetivo se mantiene para
> `MANT_VENCIDO` y `SIN_COMUNICACION` como alertas críticas V1.

### Contextos operativos

| Contexto | Dispositivo | Características |
|---|---|---|
| Torre de Control / Administración | Desktop / Multimonitor | Alta densidad, mapas vectoriales, monitoreo continuo, gestión mantenimientos (si no hay mecánico) |
| Inspección en Patios y Taller | Tablet / Mobile Web (opcional) | Uso exterior, botones táctiles amplios, formularios rápidos |
| Ruta y Cabina | **App móvil propietaria de rastreo** (React Native + Traccar Client SDK — ADR-011 aprobada) | Agente de rastreo minimalista: login de dispositivo, estado de vinculación, batería y permisos GPS. **Cero interacción del conductor durante el trayecto**; no es interfaz de usuario del sistema (RN-004, D-T07) |

> **Decisión V1:** La interfaz de gestión es **web responsive** (RNF-036/040).
> La app móvil del MVP es solo el agente de telemetría (ADR-011, DA-012
> resueltas). PWA con almacenamiento offline y sincronización bidireccional
> es **decisión pendiente** (DA) — no comprometido en V1.

---

## 2. Personas y Roles — Mapeo Canónico

> **Principio D-T01:** Los roles funcionales canónicos son los perfiles de
> `RN-004`/`RN-005`. Los identificadores RBAC técnicos son implementación
> y no reemplazan a los perfiles.

| Persona | Rol funcional (RN-004) | Identificador RBAC (implementación) | Alcance V1 |
|---|---|---|---|
| Carlos Mendoza — Administrador | Administrador (admin) | `ADMIN_FLOTA` | Completo |
| Sofía Gómez — Operadora | Operador (operador) | `OPERADOR_DESPACHO` | Completo |
| Laura Restrepo — Operadora (Finanzas) | Operador (operador) | `OPERADOR_DESPACHO` | Completo |
| Jorge Benítez — Mecánico | Encargado de Mantenimiento (opcional) | `MECANICO_TALLER` | Opcional (RN-005) |

> **Nota:** El Conductor (p. ej. Roberto Silva) es **entidad de dominio**, no usuario del sistema. Lo gestiona el Administrador vía UC-003; no tiene login ni rol.

### Matriz de Permisos (resumen)

| Módulo / Función | Admin (admin) | Operador (operador) | Mecánico* |
|---|---|---|---|
| Ver Mapa Global | ✓ | ✓ | ✓ |
| Crear/Despachar Viaje | ✓ | ✓ | ✗ |
| Actualizar Estado Viaje | ✓ | ✓ | ✗ |
| Registrar/Modificar Gastos/Vales | ✓ | ✓ | ✗ |
| Ver+Modificar Finanzas (ingresos, imputaciones, reportes) | ✓ | ✓ | ✗ |
| Ver+Modificar Mantenimiento (planes, OTs) | ✓ | ✓ | ✓ (sustituible) |
| Auditar/Liquidar/Cerrar-Reabrir Viaje | ✓ | ✓ | ✗ |
| Configuración y Roles | ✓ | ✗ | ✗ |

*Mecánico opcional; sus permisos absorbidos por Admin Flota si no está activo (RN-005). El Operador absorbe funciones financieras que antes tenía el Analista Financiero (GESTOR_FINANCIERO eliminado, fusionado en OPERADOR_DESPACHO).

---

## 3. Arquitectura de la Información — Sitemap V1

```
SCTF SISTEMA BASE
├── 1.0 Dashboard (Torre de Control)
│   ├── 1.1 Métricas / KPIs Operacionales
│   ├── 1.2 Mapa Global en Vivo (Mapbox GL JS)
│   └── 1.3 Centro de Alertas y Eventos
├── 2.0 Operaciones & Viajes
│   ├── 2.1 Tablero de Despacho (Planificación)
│   ├── 2.2 Lista de Viajes (Master Table)
│   └── 2.3 Detalle de Viaje (Live Tracking & Trazabilidad)
├── 3.0 Gestión de Flota
│   ├── 3.1 Directorio de Vehículos (Ficha Técnica)
│   ├── 3.2 Directorio de Conductores
│   └── 3.3 Dispositivos de Telemetría (Asociación y Credenciales)
├── 4.0 Mantenimiento (Módulo Dinámico)
│   ├── 4.1 Plan Preventivo / Calendario
│   ├── 4.2 Registro de Mantenimiento Realizado [Admin o Mecánico]
│   └── 4.3 Historial de Fallas e Intervenciones
├── 5.0 Finanzas & Costos
│   ├── 5.1 Auditoría de Gastos y Combustible
│   └── 5.2 Análisis de Rentabilidad por Viaje
└── 6.0 Configuración & Seguridad
    ├── 6.1 Parámetros de Empresa (Activar/Desactivar Rol Mecánico)
    └── 6.2 Parámetros de Telemetría (Umbrales de filtrado/comunicación — RF-105)
```

> **Añadido vs. v2.0 (arquitectura MVP aprobada — ADR-011):**
> - `3.3 Dispositivos de Telemetría`: registro, asociación/disociación auditada
>   (UC-018, RF-100/RF-107, RN-062/RN-064), credenciales `X-Device-Key`
>   (rotación/revocación — RF-103/RNF-068), último visto, batería y estado de
>   comunicación (§4-bis de `estados-vehiculo-viaje.md`).
> - `6.2 Parámetros de Telemetría`: umbrales de filtrado (precisión, velocidad,
>   salto — RF-105/RN-065), umbral de sin comunicación (RF-057) e intervalo
>   nominal (30 s — DA-004); cambios auditados (RN-065).
> - `1.2 Mapa Global en Vivo`: Mapbox GL JS (stack aprobado) con estados de
>   comunicación del dispositivo (Online / Recently Silent / Offline).

> **Eliminado vs. UX v1.2 (fuera de alcance V1):**
> - `3.3 Control de Vencimientos Documentales` (SOAT, licencias)
> - `2.4 Módulo de Liquidación` (fusionado en 5.2)
> - `5.2 Análisis de Rentabilidad por Viaje/Cliente` → solo por Viaje
> - `4.2 Gestión de Órdenes de Trabajo (OT)` → simplificado a Registro de Mantenimiento

---

## 4. Flujos de Usuario — Resumen

| ID | Flujo | Estado canónico | Archivo |
|---|---|---|---|
| UF-001 | Crear y Despachar Viaje | `PROGRAMADO` → `EN_CURSO` | `user-flows/uf-001-crear-viaje.md` |
| UF-002 | Registrar Gasto de Viaje | — | `user-flows/uf-002-registro-gasto.md` |
| UF-003 | Registrar Mantenimiento (delegación RN-005) | `EN_MANTENIMIENTO` → `DISPONIBLE` | `user-flows/uf-003-mantenimiento.md` |
| UF-004 | Asociar dispositivo de telemetría a vehículo (ADR-011) | Comunicación: `ONLINE` tras primera posición | `user-flows/uf-004-asociar-dispositivo.md` |

> **Detalle completo en `user-flows/`.** Todos los flujos referencian los estados
> definidos en `estados-vehiculo-viaje.md` (SSOT).

---

## 5. Design System — Resumen

Ver `design-system.md` para tokens completos.

| Token | Hex | Uso |
|---|---|---|
| `color/primary-slate` | #1E3A8A | Headers, botones primarios, navegación |
| `color/secondary-blue` | #3B82F6 | Elementos activos, puntos en mapa en tránsito |
| `color/bg-neutral` | #F8FAFC | Fondo web |
| `color/status-success` | #10B981 | `DISPONIBLE`, `FINALIZADO` |
| `color/status-warning` | #F59E0B | `EN_MANTENIMIENTO` (próximo), demora leve |
| `color/status-danger` | #EF4444 | `EN_RUTA` (alerta), `FUERA_SERVICIO`, crítico |
| `color/status-offline` | #6B7280 | `SIN_COMUNICACION`, inactivo |

**Regla de redundancia visual (WCAG AA):** Todo badge de estado incluye
**color + ícono + texto explícito** (ej: `[✓ DISPONIBLE]`, `[! ALERTA]`).

### 5-bis. Estados de Comunicación del Dispositivo en UI (ADR-011 aprobada)

Estados definidos en `estados-vehiculo-viaje.md` §4-bis (SSOT derivado de
`last_seen_at` con frecuencia nominal 30 s — DA-004). Visibles en: **Mapa Global
(1.2)**, **Ficha de Vehículo (3.1)**, **Detalle de Viaje (2.3)** y **Dashboard (1.0)**.

| Estado | Token | Ícono | Texto badge | Uso |
|---|---|---|---|---|
| `ONLINE` | `status-success` | 📶 | `[📶 EN LÍNEA]` | Dispositivo transmitiendo (last_seen ≤ 60 s) |
| `SILENCIO_RECIENTE` | `status-warning` | 📡 | `[📡 SILENCIO RECIENTE]` | Sin posiciones 1–5 min; permite actuar antes de la alerta formal |
| `OFFLINE` | `status-offline` | 📴 | `[📴 SIN COMUNICACIÓN]` | Supera umbral RF-057; alerta activa |

**Indicadores complementarios en ficha de vehículo y tarjetas de flota:**

| Elemento | Especificación |
|---|---|
| **Última comunicación** | `last_seen_at` relativo ("hace 25 s") + absoluto en tooltip; siempre visible y distinguible de la **última posición válida** (RN-044) |
| **Batería del dispositivo** | Ícono de batería con nivel: ≥ 30 % normal, 10–29 % `status-warning`, < 10 % `status-danger` (indicador R-013); texto explícito "Batería 78 %" |
| **Asociación** | Vehículo vinculado + conductor (si aplica) + fecha de asociación; acceso directo a reasignación (UF-004, RN-064: confirmación explícita si hay viaje activo) |
| **Última posición** | `tDispositivo` + precisión (`precision_m`) mostrada cuando exceda el umbral de filtrado |
| **Fuera del mapa** | Vehículos `OFFLINE` se listan en panel lateral con tiempo sin comunicación; no se muestra posición desactualizada como "actual" |

**Dashboard (1.0):** contadores de telemetría ampliados — `activos` →
`EN LÍNEA / SILENCIO RECIENTE / SIN COMUNICACIÓN` (reemplaza el par
activos/sinComunicación), alimentados por `GET /monitoreo/posiciones`.

---

## 6. Accesibilidad y Responsive

- **WCAG AA:** contraste, navegación teclado completa, `aria-label` en mapas/íconos.
- **Desktop (>1024px):** Web App **Next.js 15 + TypeScript + Tailwind + shadcn/ui + TanStack Query** (Torre Control, Finanzas, Mantenimiento Admin) — stack aprobado (ADR-011).
- **Mobile (<767px):** Web responsive. PWA/offline = decisión pendiente (DA).

---

## 7. Anexos — Fuera de Alcance V1 (detectado en UX v1.2)

| Ítem UX v1.2 | Ubicación original | Estado V1 | Comentario |
|---|---|---|---|
| Cliente | UF-001 Paso 1 | ❌ Fuera | No en RF/RN; requeriría entidad nueva |
| Tipo de Carga | UF-001 Paso 1 | ❌ Fuera | No en RF/RN |
| SOAT / Vigencia licencia | UF-001 Paso 3 | ❌ Fuera | No en RF/RN; fuera de alcance V1 |
| Control Vencimientos Documentales | Sitemap 3.3 | ❌ Fuera | Fuera de alcance V1 |
| Órdenes de Trabajo (OT) | Sitemap 4.2, UF-003, Persona 5 | ❌ Fuera | Simplificado a Registro Mantenimiento |
| PWA Offline + Sync bidireccional | Contexto 3, Estrategia Responsive | 🔶 Pendiente (DA) | No comprometido en V1 |
| Alertas velocidad/pánico/geocerca | H-02, telemetria-view §9.2 | ❌ Fuera | Solo mención como evolución futura (D-T04) |
| App móvil de gestión para conductores | Contexto 3 | ❌ Fuera | El conductor no es usuario (D-T07); la app móvil del MVP es el **agente de rastreo** (ADR-011 aprobada, React Native + Traccar Client SDK), no una interfaz del sistema |