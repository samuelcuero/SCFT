# Especificación de la App Móvil — SCTF Mobile Tracking App

> Aplicación React Native + TypeScript con Traccar Client SDK (ADR-011 aprobada).
> App deliberadamente **mínima**: el conductor no interactúa durante el viaje.

---

## 1. Alcance funcional (mínimo indispensable)

```
SCTF Mobile
├── Login / identificación del dispositivo
├── Estado del dispositivo (comunicación + credencial)
├── Vehículo asignado (asociación activa)
├── Estado de rastreo (activo/inactivo, última posición)
├── Permisos GPS (verificación y guía)
├── Estado de batería
└── Configuración mínima (intervalo de solo lectura)
```

## 2. Pantallas y componentes

### 2.1 Identificación / Login de dispositivo

| Aspecto | Especificación |
|---|---|
| Credencial | `X-Device-Key` emitida por el Administrador desde la web (3.3 Dispositivos — UF-004); se ingresa **una vez** y se almacena en almacenamiento seguro del SO (Keychain / Keystore) |
| Identificación | Al validar la credencial, la app registra `identifier` (serie/IMEI) contra `dispositivos` (RF-088) |
| Sesión | Persistente; re-autenticación solo al revocar/rotar credencial (RNF-068) |
| Errores | Credencial inválida/revocada → pantalla de bloqueo con instrucción de contactar al Administrador (CA-037) |

> La app se autentica como **dispositivo**, nunca con la sesión de un usuario del
> sistema (RF-103; el conductor no es usuario — D-T07).

### 2.2 Estado del dispositivo

- Estado de comunicación local: rastreando / en buffer / sin señal GPS / credencial inválida.
- Estado según el servidor (`GET /vehicles/{id}/telemetry/latest`): `ONLINE` / `SILENCIO_RECIENTE` / `OFFLINE` (§4-bis de `estados-vehiculo-viaje.md`).
- `last_seen_at` y resultado del último lote enviado (aceptados / duplicados / rechazados).

### 2.3 Vehículo asignado

- Muestra la asociación activa recibida del backend: placa, modelo, conductor (si aplica — RF-100).
- Read-only: la asociación/disasociación se gestiona **exclusivamente** en la web (UF-004, RF-107, RN-064); la app nunca la modifica.
- Sin asociación → banner "Dispositivo no asociado" y **no se transmiten posiciones** (evita R-021).

### 2.4 Estado de rastreo

- Indicador principal: **RASTREO ACTIVO / DETENIDO** (badge con redundancia visual — design-system §2).
- Última posición adquirida (lat/lng, precisión, `t_dispositivo` UTC).
- Contador de posiciones pendientes en buffer local (indicador de R-016).

### 2.5 Permisos GPS

- Verificación al primer arranque y tras actualizaciones del SO: `ACCESS_FINE_LOCATION` (Android) / ubicación "Siempre" (iOS).
- Guía paso a paso si el permiso falta o se degradó a "solo mientras se usa" (mitiga R-014).
- Permisos de notificaciones (servicio en primer plano Android) y exclusión de optimización de batería, solicitados con explicación.

### 2.6 Estado de batería

- Nivel reportado en cada posición (`nivelBateria`, % — RF-104).
- Indicador local con umbrales del design-system §11.1 (≥ 30 % / 10–29 % / < 10 %).
- < 10 % → sugerencia de carga (R-013); la transmisión continúa.

### 2.7 Configuración mínima

| Parámetro | Editable en app | Valor |
|---|---|---|
| Intervalo de transmisión | ❌ solo lectura | 30 s (fijado por servidor — DA-004; parámetro `telemetria.intervalo_s`) |
| URL de ingesta | ❌ solo lectura | `POST /api/v1/telemetry/positions` (ADR-005) |
| Modo de rastreo | ❌ solo lectura | Segundo plano continuo (RNF-063) |

> La configuración se recibe del backend; la app no expone ajustes que puedan
> romper la calidad del dato (RN-065: los umbrales de filtrado viven en el servidor).

---

## 3. No-objetivos (explícitos)

- ❌ Gestión de viajes, gastos, mantenimientos, reportes o finanzas (interfaces de gestión: web responsive).
- ❌ Edición de asociación dispositivo-vehículo (web + auditoría, RF-107).
- ❌ Registro manual de posiciones o kilometraje (RN-061/RF-098: todo automático).
- ❌ Chat/mensajería con el conductor (el conductor no es usuario — D-T07).
- ❌ Modo demo/pruebas con datos sintéticos en producción.

## 4. Distribución y versiones

- Instalación gestionada por la organización (MDM / distribución controlada); no requiere tienda pública en el MVP.
- La versión mínima de app compatible se valida contra el contrato de API (openapi.yaml v1.1).
- Actualizaciones de credencial y parámetros no requieren redeploy (recibidas del backend).
