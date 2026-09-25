# Comportamiento de rastreo móvil

## Flujo real

```text
GPS/GNSS del teléfono
  → Traccar Client SDK 1.0.11
  → buffer SQLite del SDK cuando es necesario
  → GET /api/v1/telemetry/osmand?id=…&timestamp=…&lat=…&lon=…
  → adaptador OsmAnd de SCTF
  → modelo canónico e ingesta transaccional
  → mensaje crudo + posición válida + actividad del dispositivo
```

No existe Traccar Server. `POST /telemetry/positions` con JSON y `X-Device-Key`
se conserva para simuladores y otras integraciones; no es el protocolo emitido
por el SDK.

## Normalización del adaptador

- `id` es la credencial opaca: se hashea para resolver el dispositivo y nunca se
  persiste en `payload_original`.
- `timestamp` acepta epoch en segundos, epoch en milisegundos o ISO 8601 y se
  normaliza a UTC.
- `lon`, `bearing` y `batt` pasan a `lng`, `rumbo` y `nivelBateria`.
- `speed` llega en nudos y se convierte a km/h multiplicando por 1.852.
- `valid=false`, coordenadas, precisión o velocidad no creíbles producen una
  trama recibida pero rechazada por calidad.
- `idMensaje` es SHA-256 de ID interno de dispositivo + instante de adquisición.

Aceptada, duplicada y rechazada por calidad responden `200`: el SDK puede retirar
la posición de su cola porque SCTF ya tomó una decisión durable. Parámetros mal
formados responden `400`; credenciales desconocidas, rotadas o revocadas, `401`.

## Orden temporal e idempotencia

Una retransmisión con el mismo dispositivo e instante genera el mismo
`idMensaje`, por lo que no repite mensajes, posiciones ni efectos. Una posición
histórica recuperada del buffer se conserva en el histórico, pero la consulta de
posición actual sigue ordenando por tiempo de adquisición y no retrocede. Rutas y
distancias también se ordenan por ese instante.

## Operación Android

Al iniciar, la app carga la credencial de Keystore, consulta `/devices/me`, llama
`init`/`setConfig` y solo ejecuta `start` si el dispositivo está activo y asociado.
El servicio en primer plano usa “Rastreo SCTF activo”. El SDK controla detección
de parada, buffering, conectividad y reintentos.

Las respuestas 4xx/5xx que no sean confirmaciones 2xx permanecen bajo la política
de reintento del SDK. La rotación exige re-enrolamiento en este MVP.

## Evidencia pendiente

La compilación, emulador, pantalla bloqueada, modo avión, reinicio, frecuencia y
consumo por modelo de teléfono deben registrarse como evidencia antes de afirmar
validación de campo. La documentación no considera esas pruebas ejecutadas hasta
que exista el artefacto reproducible.
