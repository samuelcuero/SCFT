# ADR-005 — Protocolo de integración GPS

- **ID:** ADR-005
- **Fecha:** 2026-08-24 (Actualizado: 2026-08-28 — formalizado tras aprobación de arquitectura MVP, ADR-011)
- **Estado:** ✅ Aceptada
- **Contexto de origen:** RES-003/004, R-004, SUP-001/002, RF-045/046/088, ADR-011, VT-TELE-001

## Contexto

Cada fabricante de rastreadores habla su protocolo (HTTP JSON, TCP binario, estándares tipo TR-600/NMEA). El negocio exige no depender de un fabricante (RES-004) y la V1 no puede construir N adaptadores.

## Decisión

**Protocolo canónico propio sobre HTTPS JSON** — contrato en `docs/06-api/openapi.yaml`:

- Endpoints canónicos: JSON **`POST /api/v1/telemetry/positions`** para simuladores/integraciones y adaptador OsmAnd **`GET /api/v1/telemetry/osmand`** para el SDK.
- **Autenticación a nivel de dispositivo:** `X-Device-Key` en JSON/control y la misma clave opaca como query `id` en OsmAnd. Nunca es la sesión del conductor.
- **Validación estricta con Zod** en ingesta: latitud, longitud, timestamp, accuracy obligatorios; batteryLevel, speed, heading opcionales pero validados. Nunca confiar en datos del dispositivo.
- **Idempotencia obligatoria**: clave de deduplicación `deviceId + timestamp` para tolerar reintentos del cliente móvil (buffering offline del SDK + retransmisión).
- Campos desconocidos del tercero se conservan en `extra/payload_original` (tolerancia, no rechazo).
- El adaptador OsmAnd normaliza al mismo servicio transaccional. TCP binario u otros quedan como extensión futura.

### Emisores del MVP

El emisor primario es la **app móvil propietaria (React Native + Traccar Client SDK)**, sin Traccar Server, mediante el adaptador OsmAnd. Proveedores externos podrán usar el contrato JSON como extensión futura.

## Alternativas consideradas

| Alternativa | Por qué no |
|-------------|-----------|
| Adoptar protocolo de un fabricante | Lock-in directo (R-004, viola RES-004) |
| Usar Traccar Server como intermediario obligatorio | Dependencia externa de infraestructura; el SDK permite transmisión directa al backend propio |
| Pasarela comercial de telemetría desde V1 | Costo + dependencia adicional; reevaluable como adaptador |
| Soportar 2+ protocolos nativos en V1 | Alcance; cada protocolo multiplica pruebas de ingesta |

## Consecuencias

+ Dominio inmune a cambios de fabricante; onboarding de nuevos dispositivos = configuración de API-key.
+ Idempotencia y validación en el borde protegen la calidad del dato aguas abajo (filtros, kilometraje).
− Requiere que el dispositivo/gateway soporte HTTP(S); documentar requisitos mínimos para compra de equipos.
