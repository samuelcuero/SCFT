# ADR-013 — Entorno de pruebas funcionales en AWS (Amplify + EC2)

- **ID:** ADR-013
- **Fecha:** 2026-12-10
- **Estado:** 🔶 Propuesta implementada para validación; solo entorno de **pruebas** (no producción)
- **Contexto de origen:** solicitud de desplegar el proyecto en AWS con Amplify para pruebas funcionales y de aplicación. Runbook: [`aws-amplify-pruebas.md`](../../07-despliegue/aws-amplify-pruebas.md)

## Contexto

SCTF tiene una web Next.js 15 dinámica (Server Components, Server Actions, Route Handlers), una API NestJS y PostgreSQL con la extensión TimescaleDB (migración `V004__telemetria.sql` usa `create_hypertable`). ADR-012 recomienda Render + Timescale Cloud para piloto y producción y deja AWS como alternativa a reevaluar. Se necesita ahora un entorno barato en AWS para que el equipo realice pruebas funcionales y de aplicación, con una región cercana a Colombia sin sobrecosto de São Paulo.

## Decisión

1. **Web en AWS Amplify Hosting** (plataforma `WEB_COMPUTE`, SSR), construida desde la rama dedicada **`deploy/aws-test`** del repositorio con `amplify.yml` y `appRoot: apps/web`. Amplify solo compila cuando se publica en esa rama.
2. **API y base de datos en una única instancia EC2** (`t4g.small`, Ubuntu 24.04 arm64) con Docker Compose: TimescaleDB (`timescale/timescaledb:*-pg15`), API NestJS y **Caddy** como proxy HTTPS con certificado público (`<ip-con-guiones>.sslip.io`). Solo los puertos 80/443 son públicos; SSH queda limitado a la IP del operador.
3. **Región `us-east-2` (Ohio)** para todos los recursos.
4. **Aprovisionamiento** mediante runbook (AWS CLI + consola) y scripts en `scripts/aws/`; sin infraestructura como código en esta fase.
5. **Protección de acceso:** Basic Auth de Amplify en la rama, porque la web usa `ALLOW_TEMP_MANAGEMENT_AUTH=true` (sin inicio de sesión). Los secretos (`MANAGEMENT_API_KEY`, contraseña de PostgreSQL) se generan aleatoriamente y no se versionan (`.env.aws` está ignorado por git).
6. Presupuesto de AWS con alerta a USD 30/mes; costo esperado ≈ USD 18–25/mes.

## Consecuencias

- Reutiliza la imagen y el flujo de contenedores ya validados en `Dockerfile.demo`, y mantiene compatibilidad completa con TimescaleDB.
- Punto único de falla, sin parches ni copias administradas, sin alta disponibilidad: aceptable solo para pruebas. **No usar datos reales.**
- Amplify no entrega variables de consola al runtime SSR por sí mismo; `amplify.yml` las escribe en `.env.production` durante el build (solo variables de servidor y `NEXT_PUBLIC_*`).
- La web (desde GitHub) y la API (desde el árbol de trabajo o `--ref`) pueden divergir si no se publican los mismos cambios; el script de despliegue lo advierte.
- No cambia ADR-012: la producción sigue bloqueada por autenticación real/RBAC y por RPO/RTO comprobados.

## Alternativas consideradas

| Alternativa | Motivo para no adoptarla ahora |
|---|---|
| Amazon RDS / Aurora PostgreSQL | No ofrecen la extensión `timescaledb`; las hypertables del esquema no se pueden crear. |
| AWS App Runner | En modo de mantenimiento y cerrado a clientes nuevos desde 2026-04-30. |
| ECS Express Mode (Fargate) + Timescale Cloud (Tiger Cloud) | Más gestionado y cercano a producción, pero ~USD 60–90/mes y más configuración para un entorno de pruebas. |
| Todo en Amplify | Amplify Hosting no ejecuta procesos de larga duración (NestJS) ni bases de datos. |
| São Paulo (`sa-east-1`) | Mayor costo (~30–50 %) sin beneficio funcional para pruebas. |
| Despliegue desde `main` | Se prefiere una rama dedicada para controlar explícitamente cuándo se compila y publica. |
