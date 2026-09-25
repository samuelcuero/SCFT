# Especificación de SCTF Mobile Tracker

Aplicación bare React Native + TypeScript con Traccar Client SDK. Es un agente de
rastreo mínimo; no contiene viajes, finanzas, mantenimiento ni otras funciones de
gestión.

## Estados implementados

### Enrolamiento

- El administrador aprovisiona el dispositivo y recibe una clave opaca una vez.
- La app valida esa clave mediante `GET /api/v1/devices/me` con
  `X-Device-Key` y la guarda en Android Keystore.
- La clave se usa como `deviceId` del SDK, pero nunca es el ID numérico público.
- Una clave desconocida, rotada o revocada devuelve `401` y exige enrolar otra.

### Estado del rastreador

La pantalla muestra el vehículo asignado, si el SDK está activo, el último
contacto conocido por el servidor, el intervalo, problemas de permisos y logs
diagnósticos recientes con credenciales redactadas. También permite consultar
`isTracking()`, ejecutar `requestPosition()` y recuperar `getLogs()`.

La asociación es de solo lectura. Sin vehículo asociado, la app no inicia el
rastreo y presenta “Esperando asignación”.

El wrapper React Native documentado no expone el número de posiciones en SQLite
ni la última lectura GPS local. Por eso la interfaz no inventa esos valores:
muestra el estado/logs del SDK y `lastSeenAt` del servidor.

## Configuración inicial

| Parámetro | Valor |
|---|---|
| Buffer persistente | `true` |
| Precisión | `HIGH` |
| Intervalo | 30 segundos, entregado por servidor |
| Distancia / ángulo | 0 / 0 |
| Detección de parada | activa, timeout 60 s |
| Notificación Android | “Rastreo SCTF activo” |
| Transporte | `GET /api/v1/telemetry/osmand` compatible con OsmAnd |

`HIGHEST` no se utiliza porque solicita la frecuencia máxima e ignora los límites
de intervalo/distancia. El rastreo es continuo después del enrolamiento, no se
inicia o termina por viaje.

## Seguridad y plataforma

- Android mínimo API 24; Android es la primera plataforma de aceptación.
- Debug admite HTTP para emulador/LAN. Producción requiere HTTPS tanto en la URL
  de control como en la URL de ingesta recibida.
- La credencial no se almacena en AsyncStorage, variables de entorno, logs ni
  reportes de errores.
- La app orienta sobre ubicación precisa “todo el tiempo”, notificaciones y
  restricciones de batería del fabricante.

iOS, QR, push, flujos de negocio y control de rastreo por viaje están fuera de
este hito.
