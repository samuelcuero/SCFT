# API — SCTF

> **Fase:** 06. API
> **Versión:** 1.2-draft — Actualizado 2026-09-11
> **Entradas:** `openapi.yaml`, `architecture-overview.md`, `domain-model.md`
> **Motor de referencia:** REST + JSON (OpenAPI 3.1)

---

## 1. Visión General

La API del SCTF expone los recursos del sistema mediante endpoints RESTful
organizados por Bounded Context. La especificación completa se encuentra en
`openapi.yaml`.

### Autenticación

| Método | Autenticación | Uso |
|---|---|---|
| **Bearer Token (JWT)** | Usuarios del sistema | Todos los endpoints excepto telemetría |
| **X-Device-Key** | Dispositivos y clientes JSON | `GET /devices/me`, `POST /telemetry/positions` y batch |
| **id (formulario/query)** | Traccar Client SDK (OsmAnd) | `POST /telemetry/osmand` (SDK) y `GET` (compatibilidad); nunca se registra la credencial |

### Convenciones

| Convención | Valor |
|---|---|
| Base URL | `https://api.sctf.example.com/v1` |
| Formato | JSON (`application/json`) |
| Codificación | UTF-8 |
| Paginación | `?pagina=1&limite=50` (máx 200) |
| IDs | `BIGINT` (formato `int64`) |
| Timestamps | ISO 8601 (`date-time`) |
| Errores | Formato estándar `Error` (RNF-035/050) |
| Trazabilidad | Header `X-Correlation-Id` (RNF-048) |

---

## 2. Endpoints por Bounded Context

### 2.1 Identidad y Acceso

| Método | Endpoint | Descripción | RF |
|---|---|---|---|
| `POST` | `/auth/login` | Autenticar usuario | RF-001 |
| `POST` | `/auth/logout` | Cierre de sesión | RF-002 |
| `POST` | `/auth/recuperar` | Recuperación de acceso | RF-003 |
| `GET` | `/usuarios` | Listar usuarios | RF-004 |
| `POST` | `/usuarios` | Registrar usuario | RF-004 |
| `GET` | `/usuarios/{id}` | Consultar usuario | RF-004 |
| `PATCH` | `/usuarios/{id}` | Modificar usuario | RF-004 |
| `GET` | `/roles` | Listar roles y permisos | RF-005 |

### 2.2 Operación Logística

| Método | Endpoint | Descripción | RF |
|---|---|---|---|
| `GET` | `/vehiculos` | Consultar flota | RF-010/014 |
| `POST` | `/vehiculos` | Registrar vehículo | RF-008 |
| `POST` | `/vehiculos/{id}/estado` | Cambiar estado operativo | RF-012/013 |
| `GET` | `/conductores` | Consultar conductores | RF-017 |
| `POST` | `/conductores` | Registrar conductor | RF-016 |
| `GET` | `/viajes` | Consultar viajes | RF-024 |
| `POST` | `/viajes` | Programar viaje | RF-019/020 |
| `POST` | `/viajes/{id}/inicio` | Iniciar viaje | RF-022 |
| `POST` | `/viajes/{id}/finalizar` | Finalizar viaje | RF-023 |
| `POST` | `/viajes/{id}/cancelar` | Cancelar viaje | RF-021 |

### 2.3 Finanzas

| Método | Endpoint | Descripción | RF |
|---|---|---|---|
| `GET` | `/viajes/{id}/gastos` | Gastos del viaje | RF-032 |
| `POST` | `/viajes/{id}/gastos` | Registrar gasto variable | RF-028..031 |
| `PATCH` | `/gastos/{id}` | Modificar gasto | RF-033 |
| `GET` | `/gastos-fijos` | Consultar gastos fijos | RF-038 |
| `POST` | `/gastos-fijos` | Registrar gasto fijo | RF-034..037 |

### 2.4 Telemetría

| Método | Endpoint | Descripción | RF |
|---|---|---|---|
| `POST` | `/telemetry/positions` | Ingesta de posiciones (30 s nominal, idempotente) | RF-045, RF-095, RF-102..104 |
| `POST` | `/telemetry/osmand` | Formulario `application/x-www-form-urlencoded` emitido por Traccar Client SDK | RF-045, RF-095, RF-102..104 |
| `GET` | `/telemetry/osmand` | Compatibilidad OsmAnd con parámetros query | RF-045, RF-095, RF-102..104 |
| `GET` | `/vehicles/{id}/telemetry/latest` | Última posición válida + estado del dispositivo | RF-054/055 |
| `GET` | `/vehicles/{id}/telemetry/history` | Serie temporal de posiciones válidas | RF-058 |
| `GET` | `/vehicles/{id}/telemetry/route` | Ruta reconstruida con cobertura | RF-097 |
| `GET` | `/trips/{id}/telemetry` | Resumen del viaje: distancia real/planificada y desviación | RF-059, RF-098, RF-106 |

> **Nota:** La ingesta JSON responde 202; el adaptador OsmAnd responde 200 a una
> trama aceptada, duplicada o descartada por calidad. Ambos convergen en el mismo
> servicio transaccional e idempotente. BullMQ todavía no está implementado.

### 2.5 Monitoreo

| Método | Endpoint | Descripción | RF |
|---|---|---|---|
| `GET` | `/monitoreo/posiciones` | Última posición de la flota | RF-053/055 |
| `GET` | `/monitoreo/posiciones/{vehiculoId}/historico` | Recorrido histórico — **deprecated**, usar `/vehicles/{id}/telemetry/history` | RF-058 |

### 2.6 Mantenimiento

| Método | Endpoint | Descripción | RF |
|---|---|---|---|
| `GET` | `/mantenimientos/planes` | Planes preventivos | RF-061/062 |
| `POST` | `/mantenimientos/planes` | Registrar plan | RF-061 |
| `POST` | `/mantenimientos/realizados` | Registrar mantenimiento | RF-066..068 |

### 2.7 Alertas

| Método | Endpoint | Descripción | RF |
|---|---|---|---|
| `GET` | `/alertas` | Consultar alertas | RF-069 |
| `PATCH` | `/alertas/{id}/estado` | Atender/descartar alerta | RF-071 |

### 2.8 Reportes

| Método | Endpoint | Descripción | RF |
|---|---|---|---|
| `GET` | `/reportes/dashboard` | Indicadores del panel | RF-079..083 |
| `GET` | `/reportes/{tipo}` | Reporte parametrizado | RF-072..077 |

---

## 3. Códigos de Respuesta

| Código | Significado | Uso |
|---|---|---|
| `200` | OK | Consulta exitosa, recurso modificado |
| `201` | Created | Recurso creado exitosamente |
| `204` | No Content | Eliminación exitosa (sin cuerpo) |
| `202` | Accepted | Proceso asíncrono aceptado (telemetría) |
| `400` | Bad Request | Sintaxis inválida |
| `401` | Unauthorized | No autenticado o credencial inválida |
| `403` | Forbidden | No autorizado (RBAC) |
| `404` | Not Found | Recurso no encontrado |
| `409` | Conflict | Conflicto con reglas de negocio |
| `422` | Unprocessable Entity | Datos inválidos según validación |
| `429` | Too Many Requests | Límite de tasa excedido (RNF-005) |
| `500` | Internal Server Error | Error interno (sin exposición de detalles) |

---

## 4. Errores Estándar

```json
{
  "codigo": "RN_023_VIAJE_ACTIVO",
  "mensaje": "El vehículo ya tiene un viaje activo. Finalice o cancele el viaje actual antes de programar uno nuevo.",
  "correlacionId": "550e8400-e29b-41d4-a716-446655440000"
}
```

| Campo | Tipo | Descripción |
|---|---|---|
| `codigo` | `string` | Código único del error (RN-xxx, RF-xxx) |
| `mensaje` | `string` | Mensaje comprensible con acción sugerida |
| `correlacionId` | `uuid` | ID de trazabilidad entre componentes (RNF-048) |

---

## 5. Paginación

```json
{
  "total": 150,
  "pagina": 1,
  "limite": 50,
  "items": [...]
}
```

Parámetros query:
- `pagina` (default: 1)
- `limite` (default: 50, max: 200)

---

## 6. Seguridad

### 6.1 Autenticación de Usuarios

- Bearer Token (JWT) en header `Authorization`.
- Token expira según configuración (default: 8 horas).
- Refresh token para sesiones largas (RF-001).

### 6.2 Autenticación de Dispositivos

- API Key en header `X-Device-Key` para control/JSON; el SDK usa la misma clave
  opaca como campo `id` del formulario POST OsmAnd. El adaptador GET acepta
  esa credencial en el query `id` para compatibilidad.
- Key hasheada en BD (nunca en texto plano).
- Key rotable y revocable; la rotación requiere re-enrolar la app en este MVP.
- Access logs de `/telemetry/osmand` deben excluir/redactar el cuerpo y el query string.

### 6.3 Rate Limiting

- Límite de tasa por IP y por dispositivo (RNF-005).
- Headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`.

---

## 7. Eventos de Dominio

Los eventos de dominio se definen en `contratos-eventos.md`. Son el mecanismo
de comunicación entre Bounded Contexts (PA-05).

---

## 8. Documentos Relacionados

| Documento | Contenido |
|---|---|
| `openapi.yaml` | Especificación completa OpenAPI 3.1 |
| `contratos-eventos.md` | Eventos de dominio entre Bounded Contexts |
| `../05-base-datos/schema.md` | Modelo de base de datos |
| `../05-base-datos/diccionario-datos.md` | Diccionario de datos |
| `../04-arquitectura/04-vistas-especializadas/telemetria-architecture.md` | Arquitectura del subsistema de telemetría |
| `../04-arquitectura/04-vistas-especializadas/integration-architecture.md` | Integraciones con sistemas externos |
