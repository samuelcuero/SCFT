# Especificación UX/UI — SCTF

## Estructura

| Documento | Contenido |
|---|---|
| [ux-ui-specification.md](ux-ui-specification.md) | Estrategia, hipótesis, arquitectura de información, estados de comunicación del dispositivo (§5-bis) |
| [personas.md](personas.md) | User Personas mapeadas a roles canónicos |
| [user-flows/](user-flows/) | Flujos UF-001..004 alineados a estados canónicos |
| [design-system.md](design-system.md) | Tokens, accesibilidad, componentes, batería de dispositivo (§11.1) |
| [estados-vehiculo-viaje.md](estados-vehiculo-viaje.md) | **SSOT** máquinas de estado (vehículo, viaje, alerta, telemetría, comunicación del dispositivo §4-bis) |
| [mobile/](mobile/) | **App móvil de rastreo (ADR-011 aprobada):** especificación y comportamiento de rastreo |
| [wireframes/](wireframes/) | Enlaces a Figma / exportaciones |

## Lectura recomendada

1. `estados-vehiculo-viaje.md` — define los estados canónicos que usan todos los flujos.
2. `ux-ui-specification.md` — visión general y arquitectura de información.
3. `personas.md` — perfiles humanos mapeados a roles funcionales.
4. `user-flows/` — flujos detallados (referencian estados del doc anterior).
5. `design-system.md` — tokens Figma y reglas de implementación.

## Reconciliación contra glosario y requerimientos

| Tema | UX v1.2 original | Normalizado (esta versión) | Decisión |
|---|---|---|---|
| Estado inicial de viaje | `DESPACHADO` | `PROGRAMADO` | D-T02 |
| Roles RBAC | `ADMINISTRADOR_SISTEMA`, `OPERADOR_DESPACHO`, `CONDUCTOR`, `GESTOR_FINANCIERO`, `MECANICO_TALLER` | Mapeados a roles funcionales RN-004: **3 roles finales** — `ADMIN_FLOTA` (admin), `OPERADOR_DESPACHO` (operador, absorbe Mantenimiento + Finanzas), `MECANICO_TALLER` (mecanico, opcional). `CONDUCTOR` y `GESTOR_FINANCIERO` eliminados (D-T07) | D-T01, D-T07 |
| Alertas velocidad/pánico/geocerca | Incluidas en H-02, UF, matriz | **Fuera de alcance V1** — solo mención como evolución | D-T04 |
| Entidades Cliente / Tipo de Carga / SOAT / OT / Vencimientos | En UF-001, sitemap 3.3, 4.2 | **Marcadas como fuera de alcance V1** en anexo | — |
| PWA offline + sync bidireccional | Mobile Conductor | Conductor es entidad de dominio (no usuario); V1 es web responsive para roles admin/operador/mecanico. PWA/offline = decisión pendiente (DA) | D-T07 |
| App móvil | "App móvil nativa" fuera de V1 | **App móvil propietaria de rastreo EN V1** (React Native + Traccar Client SDK — ADR-011 aprobada, DA-012 resuelta): agente de telemetría minimalista, sin interacción del conductor; la interfaz de gestión sigue siendo web. Nuevos: sitemap 3.3 Dispositivos, 6.2 Parámetros de Telemetría, UF-004, estados de comunicación Online/Silencio Reciente/Offline | ADR-011 |

## Entradas y salidas

| Tipo | Documento |
|---|---|
| Entradas | `01-requerimientos/`, `02-analisis/`, `glossary.md` |
| Salidas | `04-arquitectura/` (frontend decisions), `06-api/` (endpoints conductor), `08-pruebas/` (E2E) |