# AGENTS.md — SCTF (Sistema de Control y Telemetría de Flotas)

Monorepo for SCTF (Fleet Control and Telemetry System).

## Tech Stack & Architecture

- **Monorepo Manager:** `pnpm` + Turborepo (`pnpm-workspace.yaml`, `turbo.json`).
- **Database & ORM:** PostgreSQL + TimescaleDB (`infrastructure/docker/docker-compose.yml`), managed via Prisma (`packages/database`).
- **Backend API:** NestJS (`apps/api`) with Prisma and `@sctf/shared-types`.
- **Frontend Web:** Next.js 14 App Router (`apps/web`) with Tailwind CSS, TypeScript strict, and Mapbox GL integration.
- **Shared Packages:** `@sctf/database`, `@sctf/shared-types`.

## Developer Commands

- **Install dependencies:** `pnpm install`
- **Build all packages/apps:** `pnpm build` (via Turborepo)
- **Start local infrastructure (Postgres/Timescale + Redis):** `docker compose -f infrastructure/docker/docker-compose.yml up -d`
- **Prisma Studio / Migrations:** Run inside `packages/database` (`pnpm db:push`, `pnpm db:generate`)
- **Run Backend (NestJS):** `pnpm --filter @sctf/api dev` (runs on port 4001)
- **Run Frontend (Next.js):** `pnpm --filter @sctf/web dev` (runs on port 3000)

## Code Conventions

- **Identifiers & Database:** `snake_case` in DB tables/columns; TypeScript code uses camelCase / standard TS conventions.
- **BigInt Handling:** Prisma BigInt IDs must be serialized/converted to string when returning JSON from NestJS API.
- **Telemetry:** Smartphone GPS as MVP source (ADR-011) ingesting via `POST /telemetry`.
