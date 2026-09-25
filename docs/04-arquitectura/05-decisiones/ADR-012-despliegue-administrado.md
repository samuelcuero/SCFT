# ADR-012 — Despliegue administrado para piloto y producción

- **ID:** ADR-012
- **Fecha:** 2026-09-24
- **Estado:** 🔶 Propuesta recomendada; requiere validación de costos y aprovisionamiento
- **Contexto de origen:** `docs/07-despliegue/README.md`, costos de piloto, RNF-006/007, decisiones de seguridad y operación

## Contexto

El repositorio tiene un monorepo pnpm/Turborepo, una web Next.js dinámica, una API NestJS, PostgreSQL + TimescaleDB, migraciones SQL versionadas y una app Android de rastreo. Existe Compose para desarrollo y CI de verificación, pero no existe infraestructura de producción ni despliegue continuo. Redis/BullMQ permanece planificado y no es una dependencia funcional actual.

Se requiere un camino de despliegue con staging y producción, una región práctica para usuarios en Colombia, separación de datos/secrets, recuperación comprobable y costo bajo para un piloto. El objetivo económico acordado es menos de USD 100 mensuales, como meta y no como tope absoluto.

## Decisión propuesta

1. Usar **Render** para desplegar los servicios Node.js de web Next.js y API NestJS; mantener el contexto del repositorio raíz para instalar y compilar paquetes pnpm compartidos. Usar **Timescale Cloud** para PostgreSQL + TimescaleDB, con servicios separados por ambiente.
2. Usar Virginia (`us-east-1`) como ubicación inicial común para Render y Timescale Cloud. Revaluar São Paulo u otra región solo cuando todos los servicios de aplicación necesarios puedan co-localizarse y las mediciones de latencia lo justifiquen.
3. Mantener staging y producción separados en servicios, bases de datos, usuarios y secretos. CI exitoso puede desplegar a staging; promoción a producción requiere una aprobación humana y referencia explícita al commit validado.
4. Configurar RPO objetivo ≤ 1 hora y RTO objetivo ≤ 8 horas. Confirmar que el plan contratado y su PITR permiten cumplirlo; ensayar y registrar restauraciones antes de producción.
5. No abrir producción a usuarios reales mientras la aplicación use la clave temporal de administración. La autenticación real y RBAC constituyen una puerta de lanzamiento. No habilitar `ALLOW_TEMP_MANAGEMENT_AUTH=true` para producción.
6. Validar el APK/AAB en CI y publicar manualmente cada release en un track privado de pruebas de Google Play. Mantener claves de firma y credenciales Play fuera del repositorio.
7. Tratar USD 100/mes como objetivo revisable. El piso indicativo publicado para los cuatro servicios, workspace profesional y dos bases administradas empieza alrededor de USD 113/mes antes de almacenamiento, mayor cómputo y tráfico; solicitar aprobación si la cotización supera el objetivo, sin compartir datos productivos para reducir costos.

La selección es una recomendación para validación, no significa que existan cuentas, recursos o despliegues ya aprovisionados. La comparativa, supuestos de costos y enlaces de proveedor se mantienen en [`comparativa-proveedores.md`](../../07-despliegue/comparativa-proveedores.md).

## Consecuencias

- Reduce trabajo inicial de operación y conserva TimescaleDB, pero divide la capa de aplicación y la base entre proveedores. Aplicar TLS, credenciales restringidas, allowlist/red privada disponible y monitoreo del costo interproveedor.
- El objetivo presupuestario no cubre probablemente dos entornos productivos en sus niveles mínimos publicados. La capacidad inicial y la memoria requerida aún necesitan pruebas; no interpretar tarifas mínimas como sizing aprobado.
- Las migraciones de BD deben ejecutarse una sola vez con identidad separada antes de activar el release API. El rollback de aplicación no revierte DDL ni datos.
- La garantía de RPO/RTO depende del plan comprado y de restauraciones ensayadas; el intervalo de backups por sí solo no demuestra el RPO.
- La CI actual valida, prueba y compila; el flujo de despliegue descrito sigue siendo objetivo hasta su implementación posterior.
- Producción queda bloqueada hasta autenticar usuarios con mecanismo real, aplicar RBAC y validar secretos/telemetría en un piloto.

## Alternativas consideradas

| Alternativa | Motivo para no adoptarla inicialmente |
|---|---|
| Vercel + Render + Timescale Cloud | Añade un proveedor para Next.js y puede separar región/cómputo de API y datos; Vercel Hobby no admite uso comercial. |
| AWS App Runner + Timescale Cloud | Más configuración y operación; App Runner no lista São Paulo y no elimina la dependencia de Timescale Cloud para la extensión administrada. |
| PostgreSQL administrado genérico | No asumir compatibilidad con la extensión TimescaleDB, hypertables, compresión o políticas que requiere el esquema. |
| Una sola VM con Docker Compose | Menor costo potencial, pero aumenta la responsabilidad operativa de parches, disponibilidad, backups y recuperación, en contra de la preferencia administrada acordada. |

## Validación pendiente antes de aceptar/provisionar

- Confirmar cotización actual en USD, impuestos, almacenamiento, transferencia y tamaño mínimo de servicio.
- Confirmar versión/extensiones PostgreSQL/TimescaleDB compatibles con migraciones y datos actuales.
- Ejecutar prueba de humo y carga piloto, incluidos p95 de consultas y latencia de posiciones (ADR-008/009).
- Probar conexión TLS, allowlist/red privada y rotación de credenciales entre proveedores.
- Restaurar backup a entorno aislado y demostrar RPO ≤ 1 h / RTO ≤ 8 h.
- Cerrar autenticación real/RBAC y validar el procedimiento de release Android privado.
