# Estado de implementación

Fecha de corte: 2026-09-11. Esta matriz separa la especificación del software ejecutable.

| Área | Estado | Pendiente principal |
|---|---|---|
| Infraestructura local | Implementada | — |
| Migraciones y Prisma | Parcial | Pruebas de migración automatizadas |
| Flota, conductores y viajes | Parcial | UI operacional |
| Telemetría | Parcial | Adaptador OsmAnd y procesamiento síncrono implementados; BullMQ pendiente |
| Mapa web | Parcial | Mapa de flota e histórico |
| Autenticación web/RBAC | Planificada | Clerk; token temporal activo |
| Mantenimiento y finanzas | Parcial | Automatización y reglas completas |
| App móvil Android | Parcial | React Native + SDK implementados; build/emulador/campo pendientes de evidencia |
| R2 | Planificada | Sin implementación versionada |
| Pruebas/observabilidad | Parcial | Integración, E2E, carga y métricas |

La arquitectura canónica es `app móvil → API SCTF`; Traccar Server no se despliega. Las menciones a pruebas de campo no sustituyen una suite reproducible en el repositorio.
