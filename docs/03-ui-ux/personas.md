# User Personas — SCTF

**Mapeo a roles funcionales canónicos (RN-004/005).** Ver `glossary.md` §2, §12.

---

## Persona 1 — Carlos Mendoza
**Administrador de Flota / Logística**

| Atributo | Detalle |
|---|---|
| **Rol funcional** | Administrador de Flota / Logística |
| **Identificador RBAC** | `ADMIN_FLOTA` |
| **Contexto** | Oficina central / Torre de Control (Desktop, dual monitor 1920×1080) |
| **Objetivo principal** | Maximizar disponibilidad de flota, reducir sobrecostos, asegurar cumplimiento legal |
| **Responsabilidad extendida (empresas pequeñas)** | Asume programación, autorización y registro de mantenimientos preventivos/correctivos (RN-005) |
| **Frustraciones** | Enterarse tarde de averías graves, falta de reportes consolidados, opacidad en costos por viaje |
| **Necesidades UX** | Dashboard unificado (mapa + alertas + KPIs), gestión de mantenimientos sin cambio de interfaz, reportes exportables |

---

## Persona 2 — Sofía Gómez
**Despachadora / Operadora de Tráfico**

| Atributo | Detalle |
|---|---|
| **Rol funcional** | Operador de Despacho (sub-perfil de Admin Flota) |
| **Identificador RBAC** | `OPERADOR_DESPACHO` |
| **Contexto** | Torre de Control, ritmo ágil e interrumpido (Desktop/Laptop 1440×900) |
| **Objetivo principal** | Asignar fletes eficientemente, resolver imprevistos en ruta |
| **Necesidades UX** | Tablero de despacho optimizado (H-01 ≤ 2 min), filtrado visual de vehículos `DISPONIBLE` y conductores `APTOS`, notificaciones de alertas críticas en tiempo real |

---

## Persona 3 — Laura Restrepo
**Operadora Financiera (fusionada en rol Operador)**

| Atributo | Detalle |
|---|---|
| **Rol funcional** | Operador (operador) |
| **Identificador RBAC** | `OPERADOR_DESPACHO` |
| **Contexto** | Oficina contabilidad, trabajo concentrado con tablas y facturas (Desktop/Laptop 1920×1080) |
| **Objetivo principal** | Auditar gastos, calcular margen neto por viaje, gestionar imputaciones y reaperturas autorizadas |
| **Necesidades UX** | Auditoría de gastos con filtros potentes, visibilidad de imputaciones de gastos fijos, cierre financiero controlado, exportación CSV/XLSX |

> Nota: El rol Analista Financiero (`GESTOR_FINANCIERO`) fue eliminado y fusionado en `OPERADOR_DESPACHO` (RN-004, D-T07).

---

## Persona 4 — Jorge Benítez
**Mecánico / Encargado de Taller (OPCIONAL)**

| Atributo | Detalle |
|---|---|
| **Rol funcional** | Encargado de Mantenimiento (opcional, RN-005) |
| **Identificador RBAC** | `MECANICO_TALLER` |
| **Contexto** | Patio/Taller, manos ocupadas, exposición solar (Tablet Rugged / Smartphone 768×1024) |
| **Condición** | Solo en organizaciones con infraestructura/personal de mantenimiento dedicado. Si no existe, sus funciones las asume Carlos Mendoza (Admin Flota) — RN-005. |
| **Objetivo principal** | Ejecutar Órdenes de Trabajo (simplificado a Registro Mantenimiento V1), registrar repuestos, liberar vehículos |
| **Necesidades UX** | Formularios táctiles amplios, foto de factura/comprobante, botón "Guardar y Habilitar Vehículo" |

---

## Resumen de Mapeo

> **Nota:** El Conductor (p. ej. Roberto Silva) es **entidad de dominio**, no usuario del sistema (RN-004, D-T07). Lo gestiona el Administrador vía UC-003; no tiene login ni rol.

| Persona | Rol RN-004 | RBAC ID | Completo V1 |
|---|---|---|---|
| Carlos Mendoza | Admin (admin) | `ADMIN_FLOTA` | ✅ |
| Sofía Gómez | Operador (operador) | `OPERADOR_DESPACHO` | ✅ |
| Laura Restrepo | Operador (operador) | `OPERADOR_DESPACHO` | ✅ |
| Jorge Benítez | Encargado Mantenimiento (opcional) | `MECANICO_TALLER` | Opcional |