# SCTF Mobile Tracker

Aplicación Android-first en React Native 0.81.5 que integra
`react-native-traccar-client-sdk@1.0.11`. No usa Traccar Server: el SDK envía
OsmAnd HTTP directamente al adaptador de SCTF.

El SDK 1.0.11 envía `POST /api/v1/telemetry/osmand` con
`Content-Type: application/x-www-form-urlencoded`: `id` (la clave opaca),
`timestamp` en segundos, `lat`, `lon`, `accuracy` y las mediciones opcionales.
El backend responde `200` después de procesar la trama; conserva `GET` con
query parameters para clientes anteriores. No es una carga JSON del SDK.
Referencia: [transporte del SDK](https://github.com/traccar/traccar-client-sdk/blob/main/core/src/commonMain/kotlin/org/traccar/client/HttpUploader.kt).

Si el log muestra `Upload response 404` aunque el enrolamiento funcione,
compruebe que la API ejecutada incluya el adaptador **POST** y que
`PUBLIC_API_URL` termine en `/api/v1`. Con la URL correcta, esta corrección
solo requiere actualizar/reiniciar el backend; el APK puede conservarse.
Después, pulse **Solicitar posición** y **Actualizar estado** para comprobar
`Upload response 200` y el último contacto.

## Preparación

Requiere Node 20.19.4+, pnpm 9, JDK 17 y el Android SDK. Desde la raíz:

```bash
cp apps/mobile/.env.example apps/mobile/.env
pnpm install
pnpm --filter @sctf/mobile start
pnpm --filter @sctf/mobile android
```

El emulador Android accede al host mediante `10.0.2.2`; en debug la app también
reescribe una URL de ingesta `localhost` devuelta por la API hacia ese origen
alcanzable. Para un teléfono físico
de depuración, cambie `SCTF_MOBILE_API_URL` por la IP LAN del equipo. La API debe
publicar en `PUBLIC_API_URL` una URL que el teléfono también pueda alcanzar,
porque `/devices/me` entrega la URL final de ingesta al SDK.

```dotenv
# apps/mobile/.env
SCTF_MOBILE_API_URL=http://192.168.1.20:4001/api/v1

# apps/api/.env
PUBLIC_API_URL=http://192.168.1.20:4001/api/v1
```

Los builds release exigen HTTPS por defecto. Solo para pruebas internas por LAN,
`SCTF_MOBILE_ALLOW_HTTP=true` habilita HTTP tanto en Android como en la validación
de la app. Ninguna credencial debe ir en `.env`: la clave de dispositivo se ingresa
en la UI y se guarda con Android Keystore mediante `react-native-keychain`.

## Flujo de prueba

1. Cree un vehículo y aprovisione/asocie un dispositivo desde la web.
2. Copie la clave mostrada una sola vez.
3. Ingrese la clave en la app y acepte ubicación precisa en segundo plano y
   notificaciones.
4. Use **Solicitar posición** para una prueba inmediata, o espere el intervalo
   nominal de 30 segundos.
5. Compruebe `lastSeenAt` en la app y la última posición en la ficha web.

La app no inicia el SDK si el dispositivo no está asociado. Una rotación invalida
la clave anterior y requiere eliminar/repetir el enrolamiento.

## Verificación

```bash
pnpm --filter @sctf/mobile lint
pnpm --filter @sctf/mobile check-types
pnpm --filter @sctf/mobile test
pnpm --filter @sctf/mobile build:android
```

El build Android requiere `JAVA_HOME` apuntando a un JDK 17. iOS, publicación en
tiendas y comportamiento por fabricante todavía no forman parte de la aceptación.

## APK de prueba sin Metro

Para preparar la demo local completa (PostgreSQL/TimescaleDB, API, web y APK
configurado para un teléfono físico en la misma Wi-Fi), desde la raíz del repo:

```bash
bash scripts/demo-prepare.sh
```

El script detecta la IPv4 de la laptop; si hay varias interfaces o se ejecuta
dentro de una VM, indique la IP que sí puede alcanzar el teléfono:

```bash
bash scripts/demo-prepare.sh 192.168.1.20
```

Abre la web en `http://<IP_LAN>:3000`, publica la API en el puerto `4001`, aplica
migraciones y carga los datos de ejemplo. El APK de release para prueba interna
queda en `artifacts/demo/SCTF-demo.apk`. Requiere Docker Compose, JDK 17 y Android
SDK 36 con NDK 27.1.12297006. La base de demo usa un volumen aislado y no publica
PostgreSQL en la red. Si un firewall bloquea la demo, permita TCP 3000 y 4001 en
la red privada.

Para la app, ingrese la clave de dispositivo que entrega la web al aprovisionar
uno. La base vacía también crea el equipo de ejemplo `MOBILE-001`, asociado a
`ABC-123`, con la clave local `sctf_dev_device_key`. Esa credencial es solo para
la demo local. Solicite una posición y confirme respuesta HTTP 200/último contacto
en la app y la ficha del vehículo. El APK usa HTTP en la LAN y firma de depuración;
no se debe reutilizar fuera de esta demo.

Desde la raíz, configure `apps/mobile/.env` con `SCTF_MOBILE_API_URL` apuntando
a una API accesible desde el teléfono (incluya `/api/v1`). Configure también
`PUBLIC_API_URL` del backend con ese origen: la URL de ingesta llega de la API.
Para un release interno por LAN, use por ejemplo:

```dotenv
SCTF_MOBILE_API_URL=http://192.168.1.20:4001/api/v1
SCTF_MOBILE_ALLOW_HTTP=true
```

Sustituya la IP por la dirección real del servidor. `10.0.2.2` es la dirección
especial del host en un emulador, no una IP LAN para teléfonos físicos. Si SCTF
corre en una VM con NAT (`10.0.2.15`), configure red puente o reenvíe el puerto
4001 desde el host y use la IP LAN del host. La IP de la VM por sí sola no permite
acceso desde el teléfono. Para HTTPS, deje `SCTF_MOBILE_ALLOW_HTTP=false`.
No use `localhost` o `127.0.0.1` para un teléfono físico. Cambiar `.env` exige
recompilar el APK.

```bash
pnpm install --frozen-lockfile
cd apps/mobile/android
# Ajuste esta ruta a la instalación local del SDK.
ANDROID_HOME=/home/samuelcuero/.local/android-sdk ./gradlew assembleRelease --console=plain
adb install -r app/build/outputs/apk/release/app-release.apk
adb logcat '*:E'
```

Este release conserva la firma de depuración para pruebas internas y no activa
ProGuard. El manifest usa el placeholder `sctfUsesCleartextTraffic`: React Native
sobrescribe su propio placeholder `usesCleartextTraffic` con `false` en release.
`metro.config.js` incluye la raíz del monorepo en `watchFolders` para
que Metro vea los destinos de los enlaces de pnpm; `nodeModulesPaths` incluye
los módulos de la app y de la raíz, conservando la búsqueda local de cada paquete.
No hace falta ejecutar un servidor Metro ni borrar dependencias para compilar.
Referencia: [visibilidad de enlaces en Metro](https://metrobundler.dev/docs/configuration/#watchfolders).

Prueba mínima en un teléfono dedicado:

1. Enrole el dispositivo asociado y compruebe su vehículo.
2. Cierre la app desde multitarea y ábrala: debe conservar el enrolamiento.
3. Desactive Wi-Fi y datos móviles; pulse **Actualizar estado**. Debe mostrar
   un error recuperable sin perder la clave; reactive la red y reintente.
4. En una instalación nueva, rechace ubicación y compruebe el aviso. Concédala
   después y pulse **Actualizar estado** para reintentar. El SDK solicita los
   permisos al iniciar; confirme también la notificación de rastreo.
5. Pulse **Solicitar posición** y compruebe la posición en la ficha del vehículo.

Estos pasos requieren un teléfono/emulador y una API accesible; compilar el APK
no demuestra que la prueba de campo haya pasado. No comparta logs sin revisar y
redactar claves de dispositivo y coordenadas.
Referencia: [permisos del SDK React Native](https://www.traccar.org/traccar-client-sdk-react-native/#permissions).
