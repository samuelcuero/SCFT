# CHANGELOG — Documentación SCTF

## [2.4.0] — Guía de despliegue y recuperación (2026-09-24)

- Se incorpora `07-despliegue/` con topología administrada recomendada, comparativa
  de proveedores, costos indicativos, promoción, migraciones y operación.
- ADR-012 propone staging/producción separados, RPO ≤ 1 h / RTO ≤ 8 h,
  autenticación real como puerta productiva y publicación móvil manual privada.
- Se actualizan índices y se marca la vista de despliegue de arquitectura como
  conceptual/histórica; no se han aprovisionado servicios ni cambiado CI.

## [2.3.1] — Corrección del transporte Traccar SDK (2026-09-20)

- El SDK 1.0.11 envía formularios HTTP POST a `/api/v1/telemetry/osmand`;
  el backend ahora recibe ese método y conserva GET para clientes anteriores.
- Contrato OpenAPI y guía de API corregidos: la credencial `id` del SDK viaja
  en el formulario; la validación, deduplicación y confirmación durable son comunes.
- La prueba de integración cubre la URL anunciada al móvil, POST de formulario,
  reintentos, compatibilidad GET y rechazo de credenciales/tramas inválidas.

## [2.3.0] — Integración real Traccar SDK/OsmAnd (2026-09-11)

- Se añadió `apps/mobile` Android-first y el adaptador `GET /telemetry/osmand`.
- La clave opaca se usa como `deviceId`; SCTF la hashea y nunca persiste/loguea el query.
- Los endpoints JSON se conservan para simuladores, no como transporte del SDK.
- Las afirmaciones de campo de 2.2.0 quedan corregidas: VT-TELE-001 está pendiente
  hasta registrar evidencia de un emulador y un teléfono Android físico.

## [2.2.1] — Alineación con implementación (2026-08-31)

- Nueva matriz que separa implementación, trabajo parcial y capacidades planificadas.
- SQL versionado se declara autoridad del esquema; Prisma permanece como capa de acceso.
- Clerk/RBAC, BullMQ y R2 siguen pendientes; la app móvil ahora está parcialmente implementada.

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).
Versiones del **conjunto documental** (no confundir con versiones de producto).

## [2.2.0] — Validación MVP de telemetría móvil (DA-004/DA-012 cerradas; VT-TELE-001)

### Decisión central

**VT-TELE-001 — Prueba de campo del smartphone como fuente definitiva del MVP:**
la frecuencia de transmisión queda fijada en **30 s** y el cliente móvil de
producción es la **SCTF Mobile Tracking App** (React Native + Traccar Client SDK)
con ingesta directa al contrato propio (`POST /api/v1/telemetry/positions`).
Esto cierra **DA-004** y **DA-012**.

### Cambios realizados

| Archivo | Cambios realizados |
|---|---|
| `04-arquitectura/05-decisiones/ADR-011-fuente-telemetria-movil.md` | ✅ Nota de revisión 2026-08-28: DA-004/012 resueltas; app propietaria mínima; frecuencia 30 s; `idMensaje` determinístico; retransmisión idempotente |
| `04-arquitectura/05-decisiones/ADR-009-tiempo-real.md` | ✅ SLA concreto: 95 % de posiciones visibles en mapa/API < 5 s (DA-006 resuelta) |
| `01-requerimientos/requisitos-funcionales.md` | ✅ Nuevos RF-102..107 (idempotencia, autenticación de dispositivo, filtrado configurable, asociación auditada, distancia planificada vs real) |
| `01-requerimientos/requisitos-no-funcionales.md` | ✅ RNF-068 (seguridad de credenciales de dispositivo) |
| `01-requerimientos/reglas-de-negocio.md` | ✅ RN-064..066 (asociación auditada, deduplicación global determinística, umbrales de filtrado centralizados) |
| `01-requerimientos/criterios-de-aceptacion.md` | ✅ CA-036..039 (idempotencia, autenticación, filtrado configurable, distancia planificada vs real) |
| `01-requerimientos/srs.md` | ✅ Inventario actualizado RF/RN/RNF/CA; notas de cierre de DA-004/006/012 |
| `02-analisis/decisiones-pendientes.md` | ✅ DA-004/006/012 marcadas resueltas; volumen de referencia con 30 s añadido |
| `03-ui-ux/ux-ui-specification.md` | ✅ §5-bis (estado de comunicación del dispositivo, batería, asociación); sitemap mobile; stack Next.js 15; UF-004 |
| `03-ui-ux/estados-vehiculo-viaje.md` | ✅ §4-bis — máquina de estado de comunicación del dispositivo (`ONLINE`/`SILENCIO_RECIENTE`/`OFFLINE`) |
| `03-ui-ux/design-system.md` | ✅ Badges de comunicación + indicador de batería (§11.1) |
| `03-ui-ux/user-flows/uf-004-asociar-dispositivo.md` | ✅ Nuevo flujo de asociación/reasociación de dispositivo móvil |
| `03-ui-ux/mobile/README.md` | ✅ Nueva sección: índice de la app móvil, stack, decisiones congeladas |
| `03-ui-ux/mobile/app-specification.md` | ✅ Nueva especificación de pantallas (login de dispositivo, vehículo asignado, rastreo, permisos, batería, config mínima) y no-objetivos |
| `03-ui-ux/mobile/tracking-behavior.md` | ✅ Nuevo comportamiento de rastreo: segundo plano, buffer offline, retransmisión idempotente, manejo de fallos |
| `04-arquitectura/04-vistas-especializadas/telemetria-architecture.md` | ✅ §11.1-bis ampliado (modos de fallo móvil, autenticación X-Device-Key, idempotencia); pipeline direct ingestion; buffer |
| `04-arquitectura/04-vistas-especializadas/data-architecture.md` | ✅ Tecnología de almacén: TimescaleDB hypertables (ADR-DB-001) |
| `05-base-datos/schema.md` | ✅ Hypertables TimescaleDB (`mensajes_telemetria`, `posiciones_validas`) + compresión/retención |
| `05-base-datos/diccionario-datos.md` | ✅ Campos móviles, chunks, intervalo, estados de comunicación derivados |
| `05-base-datos/migraciones.md` | ✅ Migraciones V00x para hypertables, tipos, índices, funciones de cálculo |
| `06-api/openapi.yaml` | ✅ v1.1.0-draft: `POST /api/v1/telemetry/positions`; esquemas `TramaTelemetria`, `LoteTelemetria`; 4 endpoints de consulta; headers `X-Device-Key` |
| `06-api/README.md` | ✅ Versión, autenticación de dispositivo, eventos, validación |
| `06-api/contratos-eventos.md` | ✅ `EventoTelemetriaHueco` formalizado; eventos de asociación/credencial añadidos |
| `08-pruebas/test-strategy.md` | ✅ v2.1: suite móvil validada; §6.3 VT-TELE-001; PERF-07 ejecutado; trazabilidad RF-102..107 / RNF-063..068 |
| `08-pruebas/mapeo-ca-tc.md` | ✅ v1.1: CA-036..039 ↔ TC; VT-TELE-001 como TC-FIELD-001/002; cobertura 72 TC |
| `glossary.md` | ✅ §7-ter estados de comunicación del dispositivo; D-T10/D-T11; rangos RF/RN/RNF/CA/US/UF/TC actualizados; nota de DA-004/012 resueltas |
| `docs/README.md` | ✅ Versión 2.2; nota de telemetría actualizada; estados de carpetas |
| `README.md` (raíz) | ✅ Reconciliado: descripción del repo y enlace a docs |

### Explícitamente no decidido

- DA-005 (capacidad inicial) y DA-007 (retención): quedan para estimación de carga del piloto.
- Tecnología de cola (ADR-004/DA-010): Redis/BullMQ sigue siendo candidata.

> **Nota retroactiva (2026-08-29):** en esta misma versión **2.2.0** también se
> cerraron **DA-008** y **DA-009** mediante la ratificación de **ADR-010** (Cierre
> financiero y reapertura). Decisiones de negocio: cierre siempre manual (acción
> del operador), reapertura con ventana ilimitada, 5 condiciones de cierre
> verificables (RN-054) y matriz de autorización post-cierre (RN-055/056). El
> contrato API se completó con `POST /api/v1/viajes/{id}/cerrar-financieramente` y
> `…/reabrir-financieramente`, y el evento `finanzas.reapertura_autorizada`. Los
> checklists de ADR-010 quedaron en ✅. Las tablas `cierres_financieros` y
> `reaperturas_autorizadas` ya existían desde la Fase 5.

### Corregido

| ID | Corrección | Fase | Nota |
|---|---|---|---|
| D-T10 | Estados de comunicación del dispositivo: `ONLINE`/`SILENCIO_RECIENTE`/`OFFLINE` | 10 | Derivados de `last_seen_at`; distintos del estado operativo del vehículo |
| D-T11 | `idMensaje` determinístico por `deviceId + timestamp` | 10 | Idempotencia de retransmisión móvil |
| — | Endpoint de ingesta: `POST /api/v1/telemetry/positions` | 6 | Reemplaza `POST /telemetria` en OpenAPI/pruebas |
| — | Almacén de telemetría: PostgreSQL particionado → TimescaleDB hypertables | 5/6 | ADR-DB-001 |

---

## [2.1.0] — Telemetría móvil: smartphone como fuente del MVP (ADR-011)

### Decisión central

**ADR-011 — Uso del smartphone como fuente de telemetría (MVP):** por restricción
de presupuesto de hardware, el MVP usa el GPS/GNSS del smartphone del conductor
(`tipo_fuente = MOBILE_GPS`) con transmisión automática en segundo plano.

Niveles de certeza mantenidos en toda la documentación:

1. **Decidido:** fuente móvil para el MVP (ADR-011).
2. **Validación preliminar:** Traccar Client como herramienta de la fase de
   validación técnica. **El SCTF no depende de Traccar.**
3. **Pendiente de validación:** integración de producción con Traccar Client SDK
   u otra compatible (nueva **DA-012**); frecuencia definitiva (**DA-004** —
   30 s es solo candidato, se cierra con la prueba de campo PERF-07).

### Cambios realizados

| Archivo | Cambios realizados |
|---|---|
| `04-arquitectura/05-decisiones/ADR-011-fuente-telemetria-movil.md` | ✅ Nuevo ADR: decisión, arquitectura resultante (cola genérica + candidato Redis/BullMQ; PostgreSQL particionado según ADR-003), razones, consecuencias, evolución `DispositivoTelemetria` |
| `04-arquitectura/05-decisiones/ADR-001-fuente-kilometraje.md` | ✅ Nota MVP: con MOBILE_GPS no hay odómetro reportado; GPS_CALCULADO pasa a fuente *de facto* primaria entre anclas |
| `04-arquitectura/05-decisiones/ADR-003-almacenamiento-telemetria.md` | ✅ Nota de compatibilidad con ADR-011 |
| `04-arquitectura/README.md` | ✅ Índice de ADRs actualizado (agregados 008..010, DB-001 y 011; índice estaba desactualizado) |
| `00-product/00-product-vision.md` | ✅ Fuente de telemetría MVP + Principio Operativo (mínima intervención del conductor) + alcance/fuera de alcance actualizados |
| `00-product/problem-statement.md` | ✅ Restricciones identificadas (presupuesto, interacción mínima, segundo plano) |
| `00-product/scope-mvp.md` | ✅ Sección Telemetría rehecha: dentro/fuera de MVP explícitos |
| `00-product/kpis.md` | ✅ KPI-04..08 de telemetría móvil (entrega, latencia, disponibilidad GPS, cobertura de ruta, huecos) |
| `01-requerimientos/requisitos-funcionales.md` | ✅ RF-045/088 ajustados; nuevos RF-095..101 (telemetría móvil) |
| `01-requerimientos/requisitos-no-funcionales.md` | ✅ Nuevos RNF-063..067 (segundo plano, conectividad, latencia, consumo, integridad temporal) |
| `01-requerimientos/reglas-de-negocio.md` | ✅ Nuevas RN-059..062 (clasificación de posición, distancia por segmentos, smartphone unívoco); RN-057 duplicado resuelto → renumerado RN-063 (D-T08) |
| `01-requerimientos/casos-de-uso.md` | ✅ Nuevos UC-017..022 (transmisión automática, asociación, ruta, distancia, parada, histórico); UC-010 con actor de telemetría móvil |
| `01-requerimientos/historias-de-usuario.md` | ✅ Nuevas US-036..039 (sin historias "conductor registra ubicación") |
| `01-requerimientos/srs.md` | ✅ Alcance e inventario actualizados; DA-004/DA-012 en abiertas |
| `01-requerimientos/criterios-de-aceptacion.md` | ✅ Nuevos CA-031..035 |
| `01-requerimientos/matriz-trazabilidad.md` | ✅ Fila de telemetría móvil + notas D-T08/ADR-011 |
| `02-analisis/domain-model.md` | ✅ `DispositivoTelemetria` con `tipo_fuente`; invariantes y ownership actualizados |
| `02-analisis/procesos-de-negocio.md` | ✅ Macroproceso con "Asignar dispositivo móvil"; conductor fuera del flujo de telemetría; clasificación de posiciones y RN-061 |
| `02-analisis/riesgos.md` | ✅ Nuevos riesgos R-013..R-021 (telemetría móvil) con mitigaciones y cobertura |
| `02-analisis/decisiones-pendientes.md` | ✅ DA-004 reescrita (pendiente de prueba de campo; 30 s = candidato); nueva DA-012 |
| `02-analisis/analisis-del-sistema.md` | ✅ Fuente móvil MVP, `DispositivoTelemetria`, restricciones de la fuente |
| `04-arquitectura/04-vistas-especializadas/telemetria-architecture.md` | ✅ Nueva §2.1 (fuente móvil con niveles de certeza); flujo, modelo interno (`received_at`, `accuracy`, `battery_level`), §9.3 implicación MVP, §11.1-bis modos de fallo móvil, eventos de hueco/silencio, DA-012 |
| `04-arquitectura/04-vistas-especializadas/integration-architecture.md` | ✅ §4.1 rehecha (MVP smartphone; GPS dedicado futuro); fallos móviles; §6.4 orígenes futuros |
| `04-arquitectura/04-vistas-especializadas/data-architecture.md` | ✅ Almacén = PostgreSQL particionado (ADR-003); `received_at` como campo crítico; campos móviles; DA-011 superada |
| `05-base-datos/schema.md`, `diccionario-datos.md`, `migraciones.md`, `erd/04-telemetria.mmd` | ✅ `dispositivos.tipo_fuente` (MOBILE_GPS/DEDICATED_GPS); notas sobre odómetro ausente y last_seen (RF-101) |
| `06-api/openapi.yaml` | ✅ `POST /telemetria` documenta emisor móvil; campos `precisionM`/`nivelBateria` (pendientes de validación) |
| `06-api/contratos-eventos.md` | ✅ Nuevo evento `telemetria.hueco_detectado` (pendiente de validación) |
| `08-pruebas/test-strategy.md` | ✅ §3.2-bis (casos móviles); PERF-07 prueba de campo; trazabilidad RF-095..101 |
| `08-pruebas/mapeo-ca-tc.md` | ✅ §2.8 CA-031..035 ↔ TC (incluye TC-FIELD); resumen de cobertura actualizado |
| `04-arquitectura/06-calidad-y-restricciones/constraints.md` | ✅ Restricción de presupuesto sin hardware GPS; supuestos actualizados |
| `glossary.md` | ✅ §7-bis Telemetría móvil; D-T08 (RN-057→RN-063) y D-T09 (fuente móvil/Traccar); registro de IDs actualizado |
| `04-arquitectura/architecture-overview.md` | ✅ PA-01 generalizado; DA-004/DA-012; decisión ADR-011; diagramas con smartphone |

### Explícitamente no decidido

- Frecuencia de transmisión definitiva (DA-004): pendiente de prueba de campo.
- Cliente móvil de producción (DA-012): Traccar Client SDK u otra; pendiente.
- Tecnología de cola (ADR-004/DA-010): Redis/BullMQ es solo candidato.
- Diagramas C4 nivel 1–3 y archivos `.mmd` de arquitectura: pendientes de una
  segunda pasada (Fase 2 de esta actualización).

## [2.0.0] — Reestructuración documental (Finalizado)

### Completado

| Fase | Alcance | Commit | Estado |
|---|---|---|---|
| 0 | Índice raíz, changelog y glosario SSOT | `4a4bcfe` | ✅ |
| 1 | División de `requerimientos.tex` en módulos + fix RN-006 duplicado | `c65ebff` | ✅ |
| 2 | División de `Analisis.tex` + autoría de `domain-model.md` + diagramas Mermaid | `e8ee812` | ✅ |
| 3 | Extracción de problem-statement / scope-mvp / kpis desde la visión | `c202717` | ✅ |
| 4 | Conversión UX, máquinas de estado formales, alineación de roles y alcances | `5f9cb96` | ✅ |
| 5 | Resolución DA-001/002/008/009 + actualización completa de documentación | — | ✅ |
| 6 | Restructuración de roles: conductor solo como entidad, 3 roles finales (admin/operador/mecanico), operador con Mantenimiento+Finanzas | — | ✅ |

### Fases Completadas (0–8)

| Fase | Alcance | Commit | Estado |
|---|---|---|---|
| 6 | Diccionario de datos, ERDs por Bounded Context, ADR-DB-001, migraciones | `09f89c3` | ✅ |
| 7 | API overview, guías de endpoints, contratos de eventos de dominio | `c4c1574` | ✅ |
| 8 | Pruebas modulares, mapeo CA↔TC, assets y pase final de consistencia | `69ad63b` | ✅ |

### Cambios realizados (Fase 5 — Resolución DA-001/002/008/009)

| Archivo | Cambios realizados |
|---|---|
| `05-base-datos/schema.md` | ✅ Actualizado diagrama ERD con nuevas tablas<br/>✅ Agregada tabla `ingresos` con trazabilidad de ajustes post-cierre<br/>✅ Agregadas tablas `kilometraje_fuentes` y `conciliaciones_km` (DA-001/002)<br/>✅ Agregadas tablas `cierres_financieros` y `reaperturas_autorizadas` (DA-008/009)<br/>✅ Extendida tabla `auditoria` con operaciones CERRAR_VIAJE/REABRIR_VIAJE<br/>✅ Actualizada tabla de clasificación con nuevas tablas<br/>✅ Agregados scripts de rollback para migraciones<br/>✅ Marcadas DA-001/002 y DA-008/009 como resueltas |
| `06-api/openapi.yaml` | ✅ Agregados tags: auditoria, configuracion, catalogos<br/>✅ Agregado endpoint `/audit/entries` (GET) para consulta de auditoría<br/>✅ Agregados endpoints `/config` (GET/PUT) para configuración del sistema<br/>✅ Agregado endpoint `/catalogs/categories` (GET) para categorías de gasto<br/>✅ Agregados schemas: EntradaAuditoria, CategoriaGasto |
| `08-pruebas/test-strategy.md` | ✅ Actualizados objetivos para incluir trazabilidad de cierres y conciliación<br/>✅ Agregados casos de prueba E2E-06, E2E-07, E2E-08 para cierre/reapertura y conciliación<br/>✅ Agregada sección 3.3 Kilometraje y conciliación con casos de prueba<br/>✅ Agregada sección 3.4 Cierres y reaperturas financieras con casos de prueba<br/>✅ Actualizada numeración de secciones<br/>✅ Agregados casos de integración para cierre/reapertura y conciliación<br/>✅ Actualizado pipeline CI para incluir nuevos flujos |
| `02-analisis/domain-model.md` | ✅ Actualizado Bounded Context Finanzas con nuevas entidades<br/>✅ Actualizado Bounded Context Telemetría con nuevas entidades<br/>✅ Agregadas secciones 3.5 y 3.6 para nuevas entidades<br/>✅ Actualizados invariantes de agregados<br/>✅ Actualizados flujos de datos entre contextos<br/>✅ Actualizados datos compartidos vs. propiedad exclusiva |
| `04-arquitectura/architecture-overview.md` | ✅ Actualizadas descripciones de Bounded Contexts<br/>✅ Marcadas DA-001/002 y DA-008/009 como resueltas<br/>✅ Actualizadas secciones de áreas críticas (Kilometraje y Finanzas) |
| `01-requerimientos/srs.md` | ✅ Actualizadas decisiones abiertas para reflejar resolución de DA-001/002/008/009 |
| `01-requerimientos/reglas-de-negocio.md` | ✅ Agregadas reglas RN-057 y RN-058 para kilometraje y conciliación<br/>✅ Actualizadas reglas RN-054, RN-055, RN-056 para cierre y reapertura |
| `01-requerimientos/requisitos-funcionales.md` | ✅ Agregados requisitos RF-089, RF-090, RF-091 para cierre y reapertura<br/>✅ Agregados requisitos RF-092, RF-093, RF-094 para kilometraje y conciliación |
| `01-requerimientos/matriz-trazabilidad.md` | ✅ Agregadas reglas RN-057 y RN-058 a tabla de trazabilidad<br/>✅ Agregados módulos de cierre/reapertura y kilometraje/conciliación<br/>✅ Agregadas notas sobre implementación de DA-001/002/008/009 |

### Cambios realizados (Fase 6 — Restructuración de Roles RBAC)

**Decisión D-T07:** Roles de usuario finales = 3 (`admin`, `operador`, `mecanico`). El Conductor deja de ser rol/usuario (solo entidad de dominio). `GESTOR_FINANCIERO` se fusiona en `OPERADOR_DESPACHO`, que ahora tiene Ver+Modificar sobre Mantenimiento y Finanzas.

| Archivo | Cambios realizados |
|---|---|
| `glossary.md` | ✅ Tabla de roles reducida a 3 (admin/operador/mecanico); `CONDUCTOR` y `GESTOR_FINANCIERO` eliminados<br/>✅ Registro D-T07 añadido<br/>✅ Personas↔Roles: Roberto Silva redefinido como entidad, no usuario |
| `01-requerimientos/reglas-de-negocio.md` | ✅ RN-004: 3 roles exactos; conductor no es rol<br/>✅ RN-055: reapertura autorizada por ADMIN_FLOTA o OPERADOR_DESPACHO |
| `04-arquitectura/04-vistas-especializadas/security-architecture.md` | ✅ §6.2: fila Conductor eliminada; Operador con Mantenimiento+Finanzas<br/>✅ §6.3: matriz de datos sin Conductor; Operador accede a todos los gastos<br/>✅ §11.1: fotos de gastos solo Operador/Admin<br/>✅ §10.x: acceso financiero solo Operador/Admin |
| `03-ui-ux/ux-ui-specification.md` | ✅ Mapeo personas-roles sin Conductor ni Analista Financiero<br/>✅ Matriz de permisos: 3 columnas; Operador con Mantenimiento y Finanzas |
| `05-base-datos/schema.md` | ✅ Roles semilla = 3; nota de limpieza de CONDUCTOR en V001<br/>✅ `reaperturas_autorizadas.autorizado_por`: rol OPERADOR_DESPACHO |
| `06-api/openapi.yaml` | ✅ Schema `Rol.nombre` enumerado a 3 valores |
| `03-ui-ux/personas.md` | ✅ Persona 3 (Roberto Silva/Conductor) eliminada; Laura Restrepo como Operador financiero |
| `04-arquitectura/architecture-overview.md` | ✅ C4 sin nodo U_Cond; Web App sin "Conductor"; restricción V1 sin PWA conductor |
| `04-arquitectura/01-contexto/c4-context.md` + `context.mmd` | ✅ Actor U_Cond eliminado; U_Oper con Mantenimiento+Finanzas |
| `03-ui-ux/user-flows/uf-002-registro-gasto.md` | ✅ Actor principal = Operador (sin Conductor) |
| `03-ui-ux/design-system.md` | ✅ Breakpoint mobile ya no ligado a rol Conductor |
| `03-ui-ux/README.md` | ✅ Tabla normalización: 3 roles finales; PWA conductor = entidad |
| `08-pruebas/test-strategy.md` | ✅ §3.6 RBAC: 3 roles; verificación Operador Mantenimiento+Finanzas<br/>✅ Caso reapertura: rol OPERADOR_DESPACHO |
| `01-requerimientos/casos-de-uso.md` | ✅ UC-007/008/009: actor = Operador/Admin (sin Analista Financiero) |
| `01-requerimientos/requisitos-funcionales.md` | ✅ RF-090: reapertura por ADMIN_FLOTA o OPERADOR_DESPACHO |
| `02-analisis/domain-model.md` | ✅ Invariante ReaperturaAutorizada: OPERADOR_DESPACHO |
| `00-product/00-product-vision.md` | ✅ Perfiles de usuario: admin/operador/mecanico; conductor como entidad |
| `04-arquitectura/05-decisiones/ADR-006-autenticacion-rbac.md` | ✅ Contexto: 3 roles; conductor no autenticado |
| `04-arquitectura/05-decisiones/ADR-010-cierre-financiero.md` | ✅ Autorizaciones: GESTOR_FINANCIERO → OPERADOR_DESPACHO |
| `04-arquitectura/01-contexto/diagramas/context.mmd` | ✅ Subgraph Personas: 3 roles; FIN eliminado |

### Corregido (acumulado)

| ID | Corrección | Fase | Commit |
|---|---|---|---|
| D-T05 | Colisión `RN-006` renumerada a `RN-057` | 1 | `c65ebff` |
| D-T02 | Estado `DESPACHADO` → `PROGRAMADO` | 4 | `5f9cb96` |
| D-T01 | Roles canónicos = perfiles RN-004; RBAC IDs = implementación | 0/4 | `4a4bcfe`, `5f9cb96` |
| D-T03 | Deduplicación unificada a `id_mensaje` global (planificado) | 5 | — |
| D-T04 | Alertas velocidad/pánico/geocerca fuera de alcance V1 | 4 | `5f9cb96` |
| — | Tabla DA↔ADR en architecture-overview corregida (planificado) | 5 | — |
| — | Referencias fantasma `SRS.md` / `domain-model.md` resueltas | 1–2 | `c65ebff`, `e8ee812` |
| — | Bloque Mermaid sin cerrar + §4 faltante en architecture-overview (planificado) | 5 | — |
| — | `DA-011` marcada *Superseded by ADR-003* (planificado) | 5 | — |
| — | KPI-01 definición operativa añadida | 3 | `c202717` |
| — | `RN-006` stray "cliente" eliminado de RF-020 | 1 | `c65ebff` |
| — | Entidades fuera de alcance V1 marcadas (Cliente, SOAT, OT, vencimientos) | 4 | `5f9cb96` |
| — | PWA offline + sync bidireccional = decisión pendiente (DA) | 4 | `5f9cb96` |
| — | DA-001/002 resueltas: tablas `kilometraje_fuentes` y `conciliaciones_km` implementadas | 5 | — |
| — | DA-008/009 resueltas: tablas `cierres_financieros` y `reaperturas_autorizadas` implementadas | 5 | — |
| — | Nuevos endpoints API: `/audit/entries`, `/config`, `/catalogs/categories` | 5 | — |
| — | Nuevos requisitos: RF-089..094 para cierre/reapertura y kilometraje/conciliación | 5 | — |
| — | Nuevas reglas: RN-057/058 para kilometraje y conciliación | 5 | — |
| — | Nuevos casos de prueba E2E-06, E2E-07, E2E-08 | 5 | — |
| D-T07 | Roles de usuario finales = 3 (admin, operador, mecanico); `CONDUCTOR` eliminado como rol (solo entidad); `GESTOR_FINANCIERO` fusionado en `OPERADOR_DESPACHO` | 6 | — |

### Decisiones estructurales

- Los IDs de ADR existentes (001–007) **no se renumberan**; decisiones nuevas usan números libres (ADR-008+).
- Los `.tex` originales se eliminan tras su conversión (historial de Git los preserva).
- `glossary.md` queda congelado como fuente única de verdad de terminología (decisiones `D-Txx`).

## [1.1.0] — Agosto 2026

### Agregado (estado previo a la reestructuración)
- Documento Unificado de Requerimientos v1.1 (`requerimientos.tex`): RF-001..088, RNF-001..062, RN-001..056, UC-001..016, US-001..035, CA-001..030.
- Análisis del Sistema v1.0 (`Analisis.tex`): dominio, procesos, R-001..012, RES-001..011, SUP-001..006, DA-001..009.
- Especificación UX/UI v1.2 (`ux_ui_spec.tex`).
- Arquitectura v1.0: overview C4, vistas especializadas ×5, ADR-001..007, calidad y restricciones.
- Modelo de base de datos v1.0 (`schema.md`, PostgreSQL 15+, particionado mensual).
- Contrato API v1.0-draft (`openapi.yaml`).
- Estrategia de pruebas v1.0 (`test-strategy.md`).

## [1.0.0] — 2026

### Agregado
- Visión de producto inicial (`00-product-vision.md`).
