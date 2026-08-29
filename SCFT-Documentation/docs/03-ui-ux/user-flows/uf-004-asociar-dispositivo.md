# UF-004 — Asociar dispositivo de telemetría a vehículo (ADR-011 aprobada)

> **Caso de uso:** UC-018 · **Requisitos:** RF-046, RF-088, RF-100, RF-103, RF-107 ·
> **Reglas:** RN-038, RN-062, RN-064 · **Actor principal:** Administrador de Flota

## Objetivo

Vincular un smartphone (app SCTF Mobile + Traccar Client SDK,
`tipo_fuente = MOBILE_GPS`) a un vehículo para recibir su ubicación
automáticamente cada 30 s.

## Precondiciones

- Dispositivo registrado (RF-088) con credencial `X-Device-Key` emitida (RF-103).
- Vehículo existe y está activo.
- Usuario con rol `ADMIN_FLOTA` (o permiso equivalente).

## Flujo principal

```mermaid
flowchart TD
    A["Pantalla 3.3 Dispositivos de Telemetría"] --> B["Seleccionar dispositivo<br/>(serie, último visto, batería)"]
    B --> C["Botón 'Asociar a vehículo'"]
    C --> D{"¿Dispositivo ya asociado?"}
    D -- Sí --> E["Confirmar cierre de asociación anterior<br/>(auditada — RF-107)"]
    D -- No --> F["Buscar/Seleccionar vehículo"]
    E --> F
    F --> G{"¿Vehículo con viaje EN_CURSO?"}
    G -- Sí --> H["Confirmación explícita:<br/>advertencia de reasignación (RN-064)"]
    G -- No --> I["Confirmar asociación"]
    H --> I
    I --> J["Registrar + auditar (quién, cuándo, motivo — RF-107)"]
    J --> K["Vehículo pasa a ONLINE<br/>al recibir primera posición válida (§4-bis)"]
```

## Pasos detallados

| # | Acción | Sistema |
|---|---|---|
| 1 | Abrir `3.3 Dispositivos de Telemetría` | Lista con estado de comunicación (`ONLINE`/`SILENCIO_RECIENTE`/`OFFLINE`), batería, último visto y vehículo vinculado |
| 2 | Seleccionar dispositivo → "Asociar a vehículo" | Valida RN-038/RN-062 (un dispositivo ↔ un vehículo) |
| 3 | Elegir vehículo (búsqueda por placa) | Filtra vehículos activos |
| 4a | Si dispositivo ya estaba asociado | Diálogo: cierre de asociación anterior, registrado en auditoría |
| 4b | Si vehículo tiene viaje `EN_CURSO` | Confirmación explícita (RN-064); las posiciones ya atribuidas al viaje no se reatribuyen retroactivamente |
| 5 | Confirmar | Alta/cambio en `dispositivos.vehiculo_id` + entrada de auditoría (RF-107) |
| 6 | Resultado | Badge del vehículo pasa a `[📶 EN LÍNEA]` con la primera posición válida; visualización inmediata en Mapa Global (1.2) |

## Flujos alternativos

- **Credencial comprometida:** botón "Revocar credencial" (RF-103/RNF-068) → el dispositivo deja de autenticarse hasta emitir nueva credencial; operación auditada.
- **Dispositivo OFFLINE persistente:** acceder al historial de eventos (`HUECO_TELEMETRIA`, KPI-08) desde la ficha.
- **Disociación:** "Desasociar" con motivo obligatorio; vehículo queda sin telemetría (badge `[📴 SIN COMUNICACIÓN]`).

## Postcondición

- Las posiciones del dispositivo se atribuyen inequívocamente al vehículo (RF-100).
- Toda la trazabilidad de la asociación disponible en auditoría (UC-016).
