# 07. Despliegue — SCTF

> **Estado:** propuesta operativa para validación; no hay despliegue de producción configurado.
> **Actualizado:** 2026-09-24. Precios y regiones son una referencia consultada en esa fecha, no una cotización.
> **Entrada:** esta guía. Evaluación de proveedores: [`comparativa-proveedores.md`](comparativa-proveedores.md). Decisión arquitectónica: [`ADR-012`](../04-arquitectura/05-decisiones/ADR-012-despliegue-administrado.md).

## Propósito y estado actual

Esta fase define cómo preparar un piloto y una futura producción con servicios administrados. No crea infraestructura ni cambia el comportamiento de la aplicación. El repositorio hoy ofrece Compose para PostgreSQL/TimescaleDB y Redis local, CI de verificación en GitHub Actions y comandos de compilación; no contiene manifiestos de hosting ni una canalización que despliegue servicios.

El sistema que se desplegará inicialmente consta de:

- **Web:** Next.js 15, ejecutado como servidor Node.js (no exportación estática, porque usa Server Components, Server Actions y Route Handlers).
- **API:** monolito modular NestJS, expuesto en `/api/v1`.
- **Persistencia:** PostgreSQL con la extensión TimescaleDB; las migraciones SQL versionadas son autoridad del DDL.
- **Aplicación móvil:** cliente Android React Native que envía telemetría HTTPS directamente a la API. No se despliega Traccar Server.
- **Redis/BullMQ:** fuera del camino crítico del despliegue inicial; Redis está en Compose pero la API actual informa `redis: not_configured` y procesa telemetría de forma síncrona. Añadirlo cuando el worker asíncrono se implemente.

La vista conceptual en [`deployment-architecture.md`](../04-arquitectura/04-vistas-especializadas/deployment-architecture.md) contiene diagramas y supuestos históricos. Esta guía y ADR-012 son la referencia operativa para el estado actual.

## Topología recomendada

Se recomienda Render para los servicios web/API y Timescale Cloud para la base de datos. La recomendación prioriza despliegue desde el monorepo, servicios Node.js administrados, despliegues reversibles y compatibilidad explícita con TimescaleDB. Se selecciona Virginia (`us-east-1`) para mantener los servicios de aplicación y datos en la misma región práctica disponible en ambos proveedores; Timescale también ofrece São Paulo, pero Render actualmente no lista una región sudamericana. La web puede distribuir estáticos por CDN.

```mermaid
flowchart LR
    User[Operador web] -->|HTTPS| Web[Next.js · Render]
    Web -->|HTTPS privado / secreto de servidor| API[NestJS · Render]
    Mobile[App Android · Play testing privado] -->|HTTPS · OsmAnd| API
    API -->|TLS · credenciales restringidas| DB[(Timescale Cloud · PostgreSQL + TimescaleDB)]
    CI[GitHub Actions · CI actual] -.->|futuro: despliegue automático a staging| Staging[Staging]
    Staging -.->|promoción manual del mismo commit| Prod[Producción · aprobación humana]
```

La comunicación hacia la base de datos debe usar TLS y lista de IP permitidas o conectividad privada cuando el plan y la topología lo permitan. No publicar PostgreSQL en Internet. Las credenciales de staging y producción son distintas. No compartir datos reales con staging.

### Alternativas resumidas

| Opción | Evaluación para SCTF | Decisión |
|---|---|---|
| Render + Timescale Cloud | Servicios Node y API monorepo administrados; TimescaleDB explícito; Virginia disponible para ambos. El precio de dos entornos independientes supera probablemente el objetivo mensual. | **Recomendada** por menor fricción operativa y compatibilidad verificable. |
| Vercel + Render + Timescale Cloud | Excelente flujo para Next.js, pero la aplicación web es un servidor dinámico; suma otro proveedor y su plan Hobby no permite uso comercial. Las funciones y API en distintos proveedores requieren otra frontera de red. | No es la primera opción para este monorepo. |
| AWS administrado + Timescale Cloud | Control de red y servicios amplio, pero aumenta configuración, operación y complejidad de costos para el tamaño/capacidad actual. App Runner no ofrece São Paulo según su lista actual de regiones. | Revaluar si hacen falta controles empresariales o una huella AWS existente. |

Consulte la [comparativa con fuentes y costo indicativo](comparativa-proveedores.md) antes de crear cuentas o recursos.

## Entorno de pruebas en AWS

Existe un entorno de **pruebas funcionales** (no producción) en AWS `us-east-2`: web en AWS Amplify (rama `deploy/aws-test`, protegida con Basic Auth) y API + TimescaleDB en una instancia EC2 con Docker Compose. Ver el [runbook](aws-amplify-pruebas.md) y [ADR-013](../04-arquitectura/05-decisiones/ADR-013-entorno-pruebas-aws.md). No modifica la recomendación ni las puertas de lanzamiento de ADR-012.

## Entornos y promoción

| Entorno | Uso | Datos y acceso | Política de publicación |
|---|---|---|---|
| Local | Desarrollo; Compose local existente. | Datos sintéticos. | Sin cambios en esta fase. |
| Staging | Validación de integración, migraciones, humo y pruebas operativas. | Base y secretos separados; nunca copiar datos personales/productivos sin anonimización aprobada. | Desplegar automáticamente después de CI exitoso en `main` cuando se configure hosting. |
| Producción | Operación real, solo después de cumplir la puerta de autenticación. | Cuenta de servicio y base separadas; mínimo privilegio, copias de seguridad y monitoreo. | Sin auto-deploy; aprobación humana y promoción del commit validado en staging. |

La CI actual valida y compila, pero no despliega. El flujo anterior es el objetivo documental, no una capacidad ya configurada. Las credenciales de publicación de Play Console deben permanecer separadas de las de hosting y utilizarse solo tras revisión manual de cada release Android. El CI actual compila Android, pero no publica un artefacto AAB firmado con clave de release; el README móvil indica que el build de prueba conserva firma de depuración. Antes del track privado, establecer firma de release/Play App Signing, generar AAB, proteger la clave de carga y retener el artefacto de forma segura. No subir a Play el APK de prueba con firma de depuración.

### Puerta obligatoria de seguridad

**No habilitar producción para usuarios reales mientras la aplicación web dependa de `MANAGEMENT_API_KEY` compartida.** La configuración actual rechaza esta autenticación temporal en modo producción, salvo habilitación deliberada con `ALLOW_TEMP_MANAGEMENT_AUTH=true`; no establecer esa excepción para producción. Implementar y revisar autenticación real y RBAC antes del lanzamiento productivo. Un piloto previo, si se autoriza por separado, se mantiene no productivo, con acceso restringido y datos no sensibles; esta guía no habilita una excepción de seguridad.

## Configuración y secretos

Usar variables por servicio y ambiente en el gestor del proveedor. Nunca guardar secretos en Git, imágenes, artefactos públicos o prefijos `NEXT_PUBLIC_`.

| Servicio | Variables relevantes actuales | Reglas |
|---|---|---|
| API | `DATABASE_URL`, `PORT`, `CORS_ORIGINS`, `PUBLIC_API_URL`, `TELEMETRY_INTERVAL_SECONDS`, `MANAGEMENT_API_KEY`, `LOCAL_ACTOR_EMAIL`; `REDIS_URL` solo cuando se integre Redis. | `DATABASE_URL` restringida a la base de su ambiente; `PUBLIC_API_URL` HTTPS público terminado en `/api/v1`, alcanzable desde el teléfono; CORS limitado a los dominios web exactos. Rotar claves de dispositivo comprometidas. |
| Web | `SCTF_API_URL`, `MANAGEMENT_API_KEY`, `ALLOW_TEMP_MANAGEMENT_AUTH`, `NEXT_PUBLIC_MAPBOX_TOKEN`. | El URL de API y la clave son variables de servidor. El token Mapbox es público por diseño del cliente y debe tener restricciones de origen/cuota en Mapbox; no poner otros secretos bajo `NEXT_PUBLIC_`. |
| Android | `SCTF_MOBILE_API_URL`, `SCTF_MOBILE_ALLOW_HTTP`. | Release exige HTTPS (`SCTF_MOBILE_ALLOW_HTTP=false`). No incluir claves de dispositivo en el build; el usuario/dispositivo se enrola en la app. Firmado de release requiere una clave de firma custodiada fuera del repositorio. |

La API expone `GET /api/v1/health/live` (proceso) y `GET /api/v1/health/ready` (BD y comparación exacta de migraciones). Configurar la sonda de disponibilidad del API en `/api/v1/health/ready`; reservar `/live` para liveness cuando el proveedor separe ambas sondas. Una falta o discrepancia de migraciones devuelve `503` y debe bloquear la promoción.

La app móvil y la API deben compartir la URL pública coherente: `PUBLIC_API_URL` es anunciada al cliente para la ingesta, y `SCTF_MOBILE_API_URL` apunta al origen público `/api/v1`. Los logs de proxy/hosting deben omitir o redactar parámetros del endpoint OsmAnd: contienen el identificador/credencial opaca del dispositivo. La API actual registra el pathname, no el query string; no elevar verbosidad sin revisar la redacción.

## Construcción, migraciones y despliegue

1. Exigir CI verde en el commit a promover. El flujo actual corre migraciones/generación para pruebas, lint, tipos, pruebas API y compilación; no equivale a una migración de producción.
2. Construir Web y API desde la raíz del monorepo: pnpm necesita `pnpm-workspace.yaml`, el lockfile y paquetes compartidos. Si el proveedor ofrece filtros de cambios, incluir aplicaciones, paquetes y configuración raíz de la que dependen.
3. Ejecutar `pnpm --filter @sctf/database db:migrate` **una sola vez** por ambiente y release, usando credenciales de migración dedicadas y una tarea de pre-despliegue o ejecución controlada. No ejecutar una migración concurrente desde cada réplica API.
4. Revisar si la migración es compatible con la versión anterior de la app; aplicar patrón expandir/migrar/contraer para cambios incompatibles. El runner conserva checksums y rechaza cambios en migraciones aplicadas.
5. Desplegar API y verificar `/health/ready`; desplegar la web y ejecutar humo de login (cuando exista auth), lectura principal y consulta de telemetría. Validar recepción HTTPS de una trama con dispositivo de prueba, sin exponer coordenadas reales.
6. Tras staging aprobado, un responsable inicia producción para el mismo commit y observa readiness, errores y telemetría. Aplicar una ventana de observación antes de dar el release por estable.

Rollback de código: volver a un deploy exitoso anterior y pausar autodespliegues hasta corregir la causa. **No revertir DDL automáticamente.** La restauración/compensación de datos es un procedimiento separado, respaldado y aprobado. Para migraciones destructivas, debe existir una recuperación ensayada antes de aplicarlas.

## Backups, recuperación y objetivos

Objetivos iniciales acordados para el diseño: **RPO ≤ 1 hora** y **RTO ≤ 8 horas**. Son objetivos del sistema, no una garantía implícita del nivel de servicio del proveedor. Validarlos con prueba de restauración antes de producción y revisar si la política/retención contratada puede cumplirlos.

Timescale Cloud anuncia backups automáticos (semanales completos, diarios incrementales y WAL retenido) y PITR de 3 días en Performance. La frecuencia de backup por sí sola no determina el RPO: confirmar la semántica y ventana de recuperación efectiva para la región/plan elegidos. Conservar además exportaciones independientes cifradas según la retención aprobada en ADR-003/ADR-DB-001; esos ADRs contienen propuestas que deben reconciliarse con la política desplegada.

Antes de producción:

- habilitar protección contra borrado y alertas de fallo de backup;
- documentar responsables, acceso de emergencia y custodia de claves;
- ensayar restauración a un ambiente aislado y validar integridad financiera, migraciones y consultas;
- medir el tiempo completo de recuperación y registrar el punto recuperado para demostrar RTO/RPO;
- revisar costos de almacenamiento, egreso y retención con el crecimiento de telemetría.

## Operación, observabilidad y revisión periódica

Comprobar disponibilidad de web/API, `/health/ready`, latencia y errores API, conexiones y almacenamiento de PostgreSQL/TimescaleDB, uso de recursos, éxito de backups, expiración de certificados/dominios y fallos de despliegue. Alertar sobre errores 5xx sostenidos, readiness degradada, falta de espacio, tasa de error creciente y alertas de telemetría `SIN_COMUNICACION`. No declarar monitoreo externo configurado hasta elegir herramienta y dueño.

El API actual no reporta Redis como dependencia (`not_configured`); no crear alarmas de cola inexistente. Al introducir BullMQ, actualizar la topología, sondas, alertas, secretos, criterios de escalado y ADR correspondiente antes de desplegar workers.

Revisar trimestralmente costos reales vs. objetivo, uso de recursos, retención, resultados de restauración y necesidad de escalar. Revisar esta propuesta antes de cada lanzamiento mayor y al cambiar proveedor o nivel de servicio.
