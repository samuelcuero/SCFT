# c4-containers.md — C4 Nivel 2: Containers

> **Fuente de diagrama:** `diagramas/containers.mmd` → `containers.png`.
> **Decisión de estilo:** ADR-004 (monolito modular + workers). Ingesta: ADR-003.

---

## 1. Diagrama

```mermaid
graph TB
    WEB["SPA Web responsive"]
    subgraph SCTF["Plataforma SCTF"]
        API["API REST monolito modular"]
        INGEST["IoT Ingest Service"]
        QUEUE[["Cola"]]
        WORKER["Workers asíncronos"]
        DB[("PostgreSQL OLTP")]
        TSDB[("Particiones serie temporal")]
        CACHE[("Redis")]
    end
    GPS["Dispositivos GPS/GPRS"]
    MAP["Proveedor mapas"]
    WEB --> API
    GPS --> INGEST
    INGEST --> QUEUE --> WORKER
    WORKER --> TSDB
    WORKER --> DB
    API --> DB
    CACHE -.-> API
```

## 2. Catálogo de contenedores

| Contenedor | Tecnología propuesta | Responsabilidad | Refs clave |
|------------|----------------------|-----------------|-----------|
| **SPA Web** | Framework JS a definir (ADR futura) | Panel operativo/financiero, mapa, dashboards; responsive | RF-053…057, 079…083; RNF-033…040 |
| **API REST** | Monolito modular en capas (MVC) | Casos de uso transaccionales, RBAC, fórmulas financieras, reportes | RF-001…044, 061…088 |
| **IoT Ingest** | Servicio liviano stateless | Validar esquema mínimo + auth por dispositivo; encola crudo; responde rápido | RF-045/046/088; RNF-003 |
| **Cola** | Broker gestionado (por definir) | Amortiguación de picos, reintentos, DLQ | RNF-005/024/027 |
| **Workers** | Mismos binarios del dominio, modo consola | Dedupe/reorden/validación, odómetro, detector sin-comunicación, alertas, imputaciones periódicas | RN-038…053 |
| **PostgreSQL OLTP** | PostgreSQL 15+ | Integridad referencial y transacciones de negocio | RNF-017…021 |
| **Particiones TS** | Particionado mensual en el mismo PostgreSQL | Posiciones/mensajes alta frecuencia; retención por DROP PARTITION | R-007/R-012; DA-007 |
| **Cache** | Redis | Última posición válida (lectura caliente del mapa), sesiones/limites | RF-055; RNF-001 |

## 3. Flujos entre contenedores

1. **Operación interactiva:** SPA → API → PostgreSQL (síncrono, ACID).
2. **Telemetría (crítica):** dispositivo → Ingest → cola → worker → particiones/OLTP/cache. Asíncrono, at-least-once + idempotencia por `idMensaje`. Detalle fino: `04-vistas-especializadas/telemetria-architecture.md`.
3. **Mapa:** SPA pide teselas directo al proveedor (no pasa por backend) para no cargar la API.
4. **Jobs programados:** workers cron → evaluación planes mantenimiento, imputaciones de gastos fijos, detección sin-comunicación.

## 4. Decisiones abiertas que afectan contenedores

| DA | Impacto |
|----|---------|
| DA-004/005 | Dimensionamiento de réplicas API/workers y tamaño cola/particiones |
| DA-006 | Polling vs WebSocket/SSE entre SPA y API para “tiempo real” |
| DA-007 | Política retención/archivado particiones |

Ver ADRs `05-decisiones/` y escenarios en `06-calidad-y-restricciones/quality-attributes.md`.
