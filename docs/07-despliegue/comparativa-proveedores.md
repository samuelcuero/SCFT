# Comparativa de proveedores de despliegue

> **Fecha de consulta:** 2026-09-24. Precios en USD, sujetos a cambios, impuestos, almacenamiento, tráfico y tamaño real. No son cotizaciones.
> **Decisión relacionada:** [`ADR-012`](../04-arquitectura/05-decisiones/ADR-012-despliegue-administrado.md).

## Criterios

1. Región práctica más cercana a Colombia y posibilidad de mantener API y base de datos en la misma región.
2. PostgreSQL con TimescaleDB administrado; no sustituir TimescaleDB por PostgreSQL estándar sin revisar esquema y migraciones.
3. Soporte de Next.js dinámico, NestJS Node, pnpm/Turborepo y monorepo.
4. Despliegue reversible, sondas HTTP, secretos por ambiente, copias y recuperación.
5. Costo razonable para pilotaje; el objetivo de **menos de USD 100/mes** es orientativo para staging + producción, no un límite que autorice sacrificar aislamiento o recuperación.

## Comparación

| Opción | Ubicación y compatibilidad | Costo/operación | Evaluación |
|---|---|---|---|
| **Render + Timescale Cloud** | Render lista Oregon, Ohio, Virginia, Frankfurt y Singapur; Timescale Cloud ofrece AWS `us-east-1` (Virginia) y `sa-east-1` (São Paulo). Se puede alinear app y datos en Virginia. La web puede ejecutarse como servicio Node dinámico; conservar raíz del repo disponible para pnpm workspaces. | Render Pro workspace USD 25/mes más compute; servicio web pequeño comienza en USD 7/mes. Timescale Performance compute comienza en USD 30/mes más USD 0.177/GB-mes de almacenamiento; PITR 3 días. | **Recomendación**: menor carga de operación con extensión correcta y región común. Dimensionar memoria de Nest/Next con pruebas; la tarifa de entrada de 512 MB puede ser insuficiente. |
| **Vercel + Render + Timescale Cloud** | Vercel lista São Paulo entre regiones de infraestructura; Render no lista esa región. La web puede quedar geográficamente más cerca, pero la API y DB tendrían que alinearse en otro proveedor/región y sumar hops. Vercel soporta Next.js de forma nativa, pero el API Nest quedaría aparte. | Vercel Pro parte de USD 20 por usuario/mes e incluye USD 20 de crédito de uso; el plan Hobby es solo para uso personal/no comercial. Se suman Render y Timescale. | Adecuada si el equipo prioriza la experiencia de Next.js y acepta otra cuenta/operación; no reduce suficientemente el costo del backend/DB. |
| **AWS App Runner + Timescale Cloud** | App Runner tiene Virginia, pero no aparece São Paulo en la lista actual consultada; Timescale puede ubicarse en Virginia para co-localizar. | Modelo por consumo y más configuración AWS; la DB administrada sigue siendo un servicio externo Timescale Cloud. | Revaluar si SCTF ya depende de AWS, necesita redes/controles integrados o alcanza una escala que justifique más operación. No recomendada como primera plataforma para este piloto. |

## Estimación mínima y brecha presupuestaria

Como referencia de entrada para aislamiento completo de dos ambientes (web + API en cada uno y una instancia Timescale por ambiente):

| Componente | Supuesto de tarifa publicada | Estimación mensual indicativa |
|---|---|---:|
| Render Pro workspace | Un espacio de trabajo con un asiento | USD 25 |
| Cuatro servicios de aplicación | 2 ambientes × web/API × USD 7 mínimo por servicio | USD 28 |
| Timescale Cloud | 2 bases × compute desde USD 30 | Desde USD 60 |
| Almacenamiento Timescale | 2 × GB consumidos × USD 0.177/GB-mes | Variable |
| Tráfico, dominio, backups adicionales y mayor cómputo | Según uso/configuración | Variable |
| **Piso indicativo** | Sin almacenamiento ni sobreuso | **Desde USD 113/mes** |

El piso puede crecer porque la API/Next.js pueden requerir más memoria que el plan mínimo, y porque la retención/egreso y el tamaño de datos no se conocen hasta la prueba de carga. Es posible que un entorno individual de prueba cueste menos, pero no debe confundirse con producción ni contabilizarse como aislamiento de producción. Recomendación: mantener presupuesto como objetivo; pedir aprobación antes de provisionar si la cotización supera USD 100. No se propone compartir base de datos productiva con staging para forzar el presupuesto.

La cuenta de Play Console, dominio y Mapbox no se incluyen en esta estimación. Google Play publica una tarifa de registro de USD 25 por única vez para la cuenta de desarrollador; confirmar términos y elegibilidad al momento de abrir la cuenta.

## Fuentes oficiales consultadas

- Render: [regiones disponibles](https://render.com/docs/regions), [precios](https://render.com/pricing), [monorepos](https://render.com/docs/monorepo-support), [sondas de salud](https://render.com/docs/health-checks), [rollback](https://render.com/docs/rollbacks).
- Timescale: [regiones Cloud](https://docs.timescale.com/use-timescale/latest/regions/), [precios y niveles](https://www.timescale.com/pricing), [backups y restauración](https://docs.timescale.com/use-timescale/latest/backup-restore/backup-restore-cloud/), [PITR](https://docs.timescale.com/use-timescale/latest/backup-restore/point-in-time-recovery/).
- Vercel: [precios y planes](https://vercel.com/pricing), [uso permitido de Hobby](https://vercel.com/docs/plans/hobby), [precios regionales](https://vercel.com/docs/pricing).
- AWS: [regiones y endpoints de App Runner](https://docs.aws.amazon.com/general/latest/gr/apprunner.html).
- Android: [pruebas internas, cerradas y abiertas de Google Play](https://developer.android.com/guide/app-bundle/test), [verificación de cuenta y Play Console](https://developer.android.com/developer-verification/guides/google-play-console).
