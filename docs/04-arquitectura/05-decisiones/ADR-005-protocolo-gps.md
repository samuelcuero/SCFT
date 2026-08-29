# ADR-005 — Protocolo de integración GPS

- **ID:** ADR-005
- **Fecha:** 2026-08-24 (Actualizado: 2026-08-28 — formalizado tras aprobación de arquitectura MVP, ADR-011)
- **Estado:** ✅ Aceptada
- **Contexto de origen:** RES-003/004, R-004, SUP-001/002, RF-045/046/088, ADR-011, VT-TELE-001

## Contexto

Cada fabricante de rastreadores habla su protocolo (HTTP JSON, TCP binario, estándares tipo TR-600/NMEA). El negocio exige no depender de un fabricante (RES-004) y la V1 no puede construir N adaptadores.

## Decisión

**Protocolo canónico propio sobre HTTPS JSON** — contrato en `docs/06-api/openapi.yaml`:

- Endpoint de ingesta: **`POST /api/v1/telemetry/positions`** (lotes de posiciones, candidato de tamaño ≤500 tramas).
- **Autenticación a nivel de dispositivo** (`X-Device-Key` / device token): el smartphone se autentica como **dispositivo**, nunca con la sesión del conductor (el conductor no es usuario del sistema, D-T07). Credenciales separadas de Clerk (identidad de usuarios web).
- **Validación estricta con Zod** en ingesta: latitud, longitud, timestamp, accuracy obligatorios; batteryLevel, speed, heading opcionales pero validados. Nunca confiar en datos del dispositivo.
- **Idempotencia obligatoria**: clave de deduplicación `deviceId + timestamp` para tolerar reintentos del cliente móvil (buffering offline del SDK + retransmisión).
- Campos desconocidos del tercero se conservan en `extra/payload_original` (tolerancia, no rechazo).
- Adaptadores por protocolo (TCP binario u otros) quedan definidos como extensión futura que alimenta la misma cola.

### Emisores del MVP

El emisor primario es la **app móvil propietaria (React Native + Traccar Client SDK)**, sin intermediarios (sin Traccar Server). Proveedores externos con plataforma podrán reenviar (webhook) al mismo contrato como extensión futura.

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
