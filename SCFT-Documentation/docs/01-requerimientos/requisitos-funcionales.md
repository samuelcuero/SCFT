# Requisitos Funcionales

> Fuente: SRS v1.1. Los identificadores son normativos y estables.

## Gestion de usuarios y acceso

- **RF-001. Autenticacion de usuarios:** permitir autenticacion mediante credenciales validas.
- **RF-002. Cierre de sesion:** permitir cerrar la sesion de forma segura.
- **RF-003. Recuperacion de acceso:** permitir recuperar acceso mediante mecanismo configurado.
- **RF-004. Gestion de usuarios:** permitir registrar, consultar, modificar, activar, desactivar y eliminar usuarios con permisos administrativos.
- **RF-005. Gestion de roles:** permitir definir y administrar roles.
- **RF-006. Control de permisos:** restringir funcionalidades y datos conforme a permisos del rol.
- **RF-007. Registro de actividad:** registrar usuario, fecha, hora, operacion y recurso afectado.

## Gestion de vehiculos y flota

- **RF-008. Registro de vehiculos:** registrar placa, marca, modelo, tipo, ano y odometro inicial.
- **RF-009. Identificacion del vehiculo:** asignar identificador unico.
- **RF-010. Consulta de vehiculos:** consultar y visualizar vehiculos registrados.
- **RF-011. Actualizacion de vehiculos:** modificar informacion segun permisos.
- **RF-012. Estado operativo:** administrar `DISPONIBLE`, `EN_RUTA`, `EN_MANTENIMIENTO` y `FUERA_SERVICIO`.
- **RF-013. Cambio de estado:** cambiar estado y registrar fecha, hora, usuario y motivo cuando corresponda.
- **RF-014. Consulta de disponibilidad:** consultar vehiculos disponibles para viajes.
- **RF-015. Asociacion de conductor:** asociar un conductor a un vehiculo cuando aplique.

## Gestion de conductores

- **RF-016. Registro de conductores:** registrar la informacion necesaria para identificar y operar dentro de la flota.
- **RF-017. Consulta de conductores:** consultar informacion y estado.
- **RF-018. Asociacion conductor-vehiculo:** asociar temporalmente o durante un viaje.

## Gestion de viajes

- **RF-019. Registro de viaje:** registrar un viaje asociado a un vehiculo.
- **RF-020. Informacion del viaje:** registrar vehiculo, conductor, fechas, origen, destino, flete bruto y estado.
- **RF-021. Estados del viaje:** administrar `PROGRAMADO`, `EN_CURSO`, `FINALIZADO` y `CANCELADO`.
- **RF-022. Inicio de viaje:** registrar inicio y cambiar vehiculo a `EN_RUTA`.
- **RF-023. Finalizacion de viaje:** registrar finalizacion y actualizar estado del vehiculo conforme a reglas.
- **RF-024. Consulta de viajes:** consultar historicos y activos por vehiculo, conductor, fecha, estado y destino.

## Ingresos y gastos variables

- **RF-025. Registro del valor del flete:** registrar valor bruto del viaje.
- **RF-026. Actualizacion del valor del flete:** modificarlo antes del cierre definitivo según permisos.
- **RF-027. Consulta de ingresos:** consultar ingresos por viaje y periodo.
- **RF-028. Registro de gastos variables:** registrar combustible, peajes, viaticos y parqueaderos.
- **RF-029. Clasificacion de gastos:** clasificar cada gasto según categoria configurada.
- **RF-030. Registro del valor del gasto:** almacenar valor, fecha, descripcion y viaje.
- **RF-031. Evidencia del gasto:** asociar soporte cuando corresponda.
- **RF-032. Consulta de gastos:** consultar gastos por viaje, vehiculo o periodo.
- **RF-033. Modificacion y eliminacion de gastos:** permitirlas según permisos y estado del viaje.

## Gastos fijos

- **RF-034. Registro de gastos fijos:** registrar seguros, impuestos, depreciacion u otros por vehiculo u operacion general.
- **RF-035. Configuracion de periodicidad:** establecer periodicidad.
- **RF-036. Registro de vigencia:** establecer inicio y fin de vigencia cuando corresponda.
- **RF-037. Imputacion de gastos fijos:** calcular la proporcion para cada viaje según regla configurada.
- **RF-038. Consulta de gastos fijos:** consultar por vehiculo y periodo.

## Rentabilidad

- **RF-039. Costo total:** sumar gastos variables y gastos fijos imputados.
- **RF-040. Margen neto:** calcular ingreso menos costo total.
- **RF-041. Costo por kilometro:** calcular costo operativo por kilometro recorrido.
- **RF-042. Ingreso por kilometro:** calcular ingreso por kilometro recorrido.
- **RF-043. Rentabilidad porcentual:** calcular margen porcentual.
- **RF-044. Actualizacion de indicadores:** recalcular al cambiar informacion economica o kilometraje.

## Telemetria e integracion IoT

> Fuente de telemetria del MVP: GPS/GNSS del smartphone del conductor
> (ADR-011, arquitectura aprobada; dispositivos con `tipo_fuente = MOBILE_GPS`).

- **RF-045. Recepcion:** recibir datos del dispositivo de telemetria asociado al vehiculo (fuente MVP: GPS/GNSS del smartphone).
- **RF-046. Identificacion del dispositivo:** asociar dispositivo con vehiculo.
- **RF-047. Registro de posiciones:** almacenar posiciones geograficas.
- **RF-048. Fecha y hora:** almacenar recepcion y timestamp reportado cuando exista.
- **RF-049. Registro de kilometraje:** procesar kilometraje recibido cuando el dispositivo lo proporcione (con `MOBILE_GPS` no hay odometro reportado; ver RF-098 y ADR-001).
- **RF-050. Actualizacion del kilometraje:** actualizar acumulado a partir de datos validos.
- **RF-051. Validacion:** validar datos antes de tratarlos como informacion valida.
- **RF-052. Datos invalidos:** identificar y registrar datos que incumplan reglas.

## Telemetria movil (ADR-011 — arquitectura aprobada tras VT-TELE-001)

> Fuente MVP: GPS/GNSS del smartphone del conductor (`tipo_fuente = MOBILE_GPS`),
> app propietaria **React Native + Traccar Client SDK**, frecuencia nominal
> **30 segundos** (DA-004 resuelta), ingesta directa sin Traccar Server (DA-012 resuelta).

- **RF-095. Transmision automatica:** permitir la transmision de posiciones sin requerir intervencion continua del conductor, a la frecuencia nominal de 30 segundos.
- **RF-096. Operacion en segundo plano:** permitir que la adquisicion de posiciones permanezca activa con la pantalla del dispositivo apagada (validado en prueba de campo VT-TELE-001).
- **RF-097. Reconstruccion de ruta:** reconstruir la ruta recorrida a partir de la secuencia temporal de posiciones validas.
- **RF-098. Calculo de distancia:** calcular la distancia recorrida como suma de las distancias entre posiciones validas consecutivas filtradas (P1 → P2 → … → Pn); nunca como distancia geografica directa entre origen y destino.
- **RF-099. Estado movimiento/parada:** determinar el estado de movimiento o parada a partir de la informacion disponible.
- **RF-100. Asociacion dispositivo-conductor-vehiculo:** asociar cada dispositivo movil a un vehiculo y, cuando aplique, a un conductor.
- **RF-101. Deteccion de silencio:** detectar cuando un dispositivo dejo de reportar y generar el evento/alerta correspondiente (extiende RF-057).
- **RF-102. Ingesta idempotente:** aceptar y procesar posiciones retransmitidas (buffer offline del cliente) sin duplicar efectos; la clave de deduplicacion es `deviceId + timestamp` de adquisicion.
- **RF-103. Autenticacion de dispositivo:** autenticar el cliente movil con credencial a nivel de dispositivo (`X-Device-Key` / device token), independiente de la identidad de usuarios del sistema; la credencial es rotable y revocable por un administrador.
- **RF-104. Validacion estricta en ingesta:** validar en el borde los campos de cada posicion (obligatorios: latitud, longitud, timestamp, accuracy; opcionales validados: batteryLevel, speed, heading, altitude, motion); los campos desconocidos del emisor se conservan en `payload_original` sin rechazar la trama.
- **RF-105. Filtrado de posiciones configurable:** aplicar criterios de filtrado configurables (no constantes de codigo): precision maxima aceptable, velocidad maxima creible entre puntos consecutivos y salto maximo entre posiciones consecutivas; las posiciones excluidas se clasifican `FILTRADA` (RN-059).
- **RF-106. Distancia planificada vs. real:** registrar dos conceptos de distancia independientes por viaje: distancia planificada (fuente: servicio de routing) y distancia real (suma de segmentos GPS filtrados — RF-098), habilitando KPIs de desviacion (km y %).
- **RF-107. Auditoria de asociacion:** registrar trazabilidad completa de alta, cambio y baja de asociaciones dispositivo-vehiculo (quien, cuando, motivo), incluyendo reasignaciones durante viaje activo.

## Monitoreo e historial geografico

- **RF-053. Mapa:** visualizar ubicacion de vehiculos con telemetria activa.
- **RF-054. Ubicacion individual:** consultar un vehiculo especifico.
- **RF-055. Actualizacion de posicion:** actualizar al recibir telemetria valida.
- **RF-056. Estado operativo en mapa:** mostrar estado asociado a la ubicacion.
- **RF-057. Sin comunicacion:** identificar vehiculos fuera del intervalo configurado.
- **RF-058. Recorrido historico:** consultar recorrido por periodo.
- **RF-059. Consulta de kilometraje:** consultar acumulado y recorrido por periodo.
- **RF-060. Eventos de telemetria:** consultar eventos relevantes.

## Mantenimiento preventivo

- **RF-061. Planes:** registrar planes preventivos.
- **RF-062. Intervalos:** configurar intervalos por kilometraje y/o tiempo.
- **RF-063. Kilometraje restante:** calcular kilometraje o tiempo restante.
- **RF-064. Alertas proximas:** alertar al aproximarse al umbral.
- **RF-065. Alertas vencidas:** alertar al superar el umbral.
- **RF-066. Registro:** registrar mantenimiento realizado.
- **RF-067. Historial:** conservar fecha, kilometraje, tipo y observaciones.
- **RF-068. Proximo mantenimiento:** actualizarlo después del registro.

## Alertas, reportes, dashboard y auditoria

- **RF-069. Gestion de alertas:** generar y consultar alertas operativas.
- **RF-070. Tipos de alertas:** mantenimiento proximo/vencido, perdida de comunicacion y telemetria invalida/inconsistente.
- **RF-071. Estado de alertas:** marcar pendiente, atendida o descartada.
- **RF-072. Reporte de flota:** generar reporte del estado actual.
- **RF-073. Reporte financiero:** generar ingresos, gastos, costos y margen por viaje.
- **RF-074. Reporte por vehiculo:** consultar indicadores operativos y financieros.
- **RF-075. Reporte de mantenimiento:** generar historial y estado.
- **RF-076. Reporte de kilometraje:** generar por vehiculo y periodo.
- **RF-077. Filtros:** filtrar reportes por fecha, vehiculo, viaje, estado, conductor y criterios relevantes.
- **RF-078. Exportacion:** exportar consultas y reportes a formatos definidos.
- **RF-079. Dashboard general:** proporcionar panel con indicadores de operacion.
- **RF-080. Indicadores de flota:** mostrar disponibles, en ruta, mantenimiento y fuera de servicio.
- **RF-081. Indicadores financieros:** mostrar ingresos, costos y rentabilidad por periodo.
- **RF-082. Indicadores de mantenimiento:** mostrar proximos y vencidos.
- **RF-083. Indicadores de telemetria:** mostrar activos y sin comunicacion.
- **RF-084. Historial de modificaciones:** auditar vehiculos, viajes, gastos, mantenimientos y configuracion.
- **RF-085. Consulta de auditoria:** permitir consulta autorizada del historial.
- **RF-086. Categorias y catalogos:** administrar categorias de gastos, tipos de mantenimiento y catalogos.
- **RF-087. Parametros:** configurar intervalos, tiempos sin comunicacion y reglas de imputacion.
- **RF-088. Dispositivos IoT:** registrar, asociar, activar, desactivar y consultar dispositivos de telemetria (MVP: smartphone del conductor con `tipo_fuente = MOBILE_GPS`, ADR-011).

## Cierre y reapertura financiera (DA-008/009)

- **RF-089. Cierre de viaje:** cerrar financieramente un viaje registrando snapshot de indicadores y kilometraje al momento del cierre.
- **RF-090. Reapertura autorizada:** permitir reapertura de viaje cerrado con autorizacion de rol ADMIN_FLOTA o OPERADOR_DESPACHO (este absorbe funciones financieras).
- **RF-091. Auditoria de reapertura:** registrar motivo, campos modificados y recalculo automatico de indicadores.

## Kilometraje y conciliacion (DA-001/002)

- **RF-092. Registro de fuentes:** registrar kilometraje desde multiples fuentes (odometro, GPS calculado, dispositivo, manual) con prioridad.
- **RF-093. Conciliacion:** registrar discrepancias entre fuentes y resolver con justificacion y trazabilidad.
- **RF-094. Fuente oficial:** determinar kilometraje oficial segun prioridad de fuentes configurada.
