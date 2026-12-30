# Política de Seguridad

## Credenciales y datos de ejemplo

Este repositorio **no contiene credenciales reales ni secretos de producción**.

Los siguientes valores aparecen en documentación, seeds y pruebas automatizadas únicamente como fixtures para desarrollo local y CI:

| Valor / Archivo | Propósito |
|---|---|
| `change-me-for-local-development` | Placeholder en archivos `*.env.example` |
| `sctf_dev_device_key` | Clave del dispositivo ficticio `MOBILE-001` creado por `prisma/seed.ts` en entornos locales |
| `admin@sctf.local` | Usuario administrador ficticio creado por el seed local (`LOCAL_ACTOR_EMAIL`) |
| `ci-management-key` / `integration-management-key` | Claves efímeras exclusivas para GitHub Actions y pruebas de integración sobre `sctf_test` |
| `postgresql://postgres:postgres@localhost:5432/sctf` | Conexión al contenedor Docker local de PostgreSQL + TimescaleDB |

En entornos de prueba o producción (`NODE_ENV=production`), la web exige configuración explícita de `ALLOW_TEMP_MANAGEMENT_AUTH=true` mientras la autenticación definitiva (Clerk/RBAC) no esté implementada. Los secretos reales se generan con `openssl rand -hex 32` mediante los scripts de preparación y se almacenan únicamente en archivos ignorados por Git (`.env`, `.env.local`, `.env.demo`, `.env.aws`).

## Controles preventivos en el repositorio

- `.gitignore` bloquea archivos `.env` / `.env.*` (permitiendo solo plantillas `*.example`), llaves privadas (`*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.jks`, `*.keystore`), volcados de base de datos y directorios locales de herramientas.
- `pnpm check:secrets` (ejecutado también en CI mediante [`.github/workflows/ci.yml`](.github/workflows/ci.yml)) falla si detecta archivos sensibles rastreados o patrones de claves/tokens conocidos en el árbol versionado.
- Los logs de NestJS redactan el query string de `/telemetry/osmand` para no exponer credenciales de dispositivo.

## Reporte de vulnerabilidades

Si descubres una vulnerabilidad de seguridad o una posible exposición de secretos en este repositorio, **no abras un issue público**. Repórtala de forma privada a través de GitHub Security Advisories (*Security → Report a vulnerability*) o contactando directamente al mantenedor en su perfil de GitHub (`@samuelcuero`).

Incluye una descripción clara del hallazgo, pasos para reproducirlo y el impacto estimado.
