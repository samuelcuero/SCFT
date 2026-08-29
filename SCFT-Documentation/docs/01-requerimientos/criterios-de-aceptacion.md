# Criterios de Aceptación

> Formato: **Dado** contexto · **Cuando** acción · **Entonces** resultado esperado.

## Acceso
- **CA-001. Inicio de sesión exitoso** (`US-001, RF-001`): Dado un usuario activo con credenciales válidas, cuando introduce correctamente sus credenciales, entonces se autentica y muestra el panel correspondiente.
- **CA-002. Rechazo de credenciales inválidas** (`US-001, RF-001`): Dado que el usuario proporciona credenciales incorrectas, cuando intenta iniciar sesión, entonces se rechaza con mensaje de error sin revelar datos sensibles.

## Vehículos
- **CA-003. Registro de vehículo** (`US-004, RF-008`): Dado que el usuario tiene permisos de gestión de vehículos, cuando registra campos obligatorios válidos, entonces crea el vehículo y le asigna identificador único.
- **CA-004. Placa duplicada** (`US-004, RN-007`): Dado que ya existe un vehículo activo con una placa, cuando se registra otra con la misma placa, entonces se rechaza e informa que la placa ya está registrada.
- **CA-005. Consulta de disponibilidad** (`US-007, RF-014`): Dado que existen vehículos en distintos estados, cuando se consultan disponibles, entonces solo se muestran los que cumplen las condiciones de disponibilidad.

## Viajes
- **CA-006. Programación de viaje** (`US-010, RF-019..021`): Dado un vehículo disponible y un conductor habilitado, cuando se registra un nuevo viaje, entonces se crea en estado `PROGRAMADO`.
- **CA-007. Vehículo no disponible** (`US-010, RN-010..013`): Dado que el vehículo está en mantenimiento, fuera de servicio o en ruta, cuando se intenta asignar a un viaje, entonces se impide la asignación.
- **CA-008. Inicio de viaje** (`US-011, RF-022`): Dado un viaje programado con vehículo disponible, cuando se inicia, entonces el viaje pasa a `EN_CURSO` y el vehículo a `EN_RUTA`.
- **CA-009. Doble asignación** (`RN-023`): Dado que un vehículo tiene un viaje activo, cuando se intenta asignar otro, entonces se rechaza.

## Gastos y rentabilidad
- **CA-010. Registro de gasto** (`US-015, RF-028..030`): Dado un viaje válido, cuando se registra categoría y valor válidos, entonces se guarda asociado al viaje y se actualizan indicadores.
- **CA-011. Gasto inválido** (`RN-029`): Dado que el usuario introduce un valor de gasto no válido, cuando intenta guardarlo, entonces se rechaza y explica el dato a corregir.
- **CA-012. Distribución de gasto fijo** (`US-017, RF-037`): Dado un gasto fijo vigente y una regla de distribución, cuando se ejecuta la imputación, entonces se distribuye según el método configurado y se registra el resultado.
- **CA-013. Cálculo del margen neto** (`US-019, RF-040`): Dado un viaje con ingreso y costos válidos, cuando se calcula su rentabilidad, entonces el margen es ingreso menos costo total.
- **CA-014. Kilometraje inexistente** (`US-020, RF-041`): Dado un viaje sin kilometraje válido, cuando se consulta el costo por kilómetro, entonces el indicador no se muestra como definitivo y se informa la falta de kilometraje.

## Telemetría y monitoreo
- **CA-015. Telemetría válida** (`US-021, RF-045..051`): Dado un dispositivo correctamente asociado, cuando se recibe una trama válida, entonces se procesa, almacena y actualiza posición y kilometraje si están disponibles.
- **CA-016. Telemetría inválida** (`RF-051, RF-052`): Dado que se recibe una trama que no cumple validación, cuando se procesa, entonces no actualiza información operativa y registra el evento.
- **CA-017. Mensaje duplicado** (`RN-042`): Dado que una trama ya fue procesada, cuando se recibe la misma trama, entonces no duplica evento ni incrementa artificialmente el kilometraje.
- **CA-018. Visualización en mapa** (`US-022, RF-053`): Dado que existe una posición válida, cuando se accede al mapa, entonces el vehículo se visualiza en su última posición válida.
- **CA-019. Vehículo sin comunicación** (`US-025, RF-057`): Dado que un vehículo supera el intervalo máximo sin transmitir, cuando se evalúa la comunicación, entonces se identifica sin comunicación y genera la alerta.

## Mantenimiento y alertas
- **CA-020. Configuración de mantenimiento** (`US-026, RF-061/062`): Dado que el usuario posee permisos, cuando configura un plan por km y/o tiempo, entonces se registra la condición y se calcula el próximo vencimiento.
- **CA-021. Mantenimiento por kilometraje** (`US-027, RF-062..064`): Dado un umbral de kilometraje, cuando el kilometraje alcanza el umbral preventivo, entonces se genera la alerta.
- **CA-022. Mantenimiento por tiempo** (`US-027, RF-062..065`): Dado un límite temporal, cuando se alcanza la fecha, entonces se genera la alerta.
- **CA-023. Dos condiciones** (`RN-047`): Dado un mantenimiento por km y tiempo, cuando se cumple primero cualquiera de las dos, entonces se considera vencido o próximo según el umbral.
- **CA-024. Registro de mantenimiento** (`US-029, RF-066..068`): Dado un mantenimiento programado, cuando se registra el realizado, entonces se guarda, conserva historial y calcula el siguiente.
- **CA-025. Gestión de alerta** (`US-030, US-031, RF-069..071`): Dado una alerta pendiente, cuando un usuario autorizado la atiende, entonces cambia de estado y registra quién y cuándo.

## Reportes, dashboard, auditoría y cierre
- **CA-026. Dashboard** (`US-032, RF-079..083`): Dado que existen datos operativos, cuando se accede al dashboard, entonces se muestran los indicadores disponibles según permisos.
- **CA-027. Reporte financiero** (`US-033, RF-073`): Dado que existen viajes con información financiera, cuando se genera el reporte, entonces se muestran ingresos, gastos, costos y margen según filtros.
- **CA-028. Auditoría** (`US-003, RF-007, RF-084..085`): Dado que un usuario realiza una operación auditable, cuando finaliza correctamente, entonces se registran usuario, fecha, hora, operación y recurso.
- **CA-029. Cierre financiero** (`RN-054, RN-055`): Dado que un viaje cumple las condiciones de cierre, cuando un usuario autorizado lo cierra, entonces se impiden modificaciones financieras normales y se exige autorización especial posterior.
- **CA-030. Recálculo post-modificación** (`RN-056`): Dado un viaje cerrado con una modificación financiera autorizada, cuando se guarda, entonces se recalculan los indicadores y se registra en auditoría.

## Telemetría móvil (ADR-011 — aprobada)
- **CA-031. Transmisión automática en segundo plano** (`US-039, RF-095, RF-096, RNF-063`): Dado un smartphone asociado a un vehículo con la app de rastreo activa, cuando la pantalla se apaga durante la operación, entonces el dispositivo continúa adquiriendo y transmitiendo posiciones automáticamente (frecuencia nominal 30 s).
- **CA-032. Tolerancia a pérdida de conectividad** (`RF-095, RNF-064`): Dado un dispositivo sin conectividad temporal, cuando se recupera la conexión, entonces las posiciones adquiridas localmente se retransmiten y procesan sin duplicar efectos (RN-042, RN-066) ni perder las ya adquiridas.
- **CA-033. Distancia por segmentos** (`RF-098, RN-061, RN-060`): Dada una secuencia de posiciones válidas de un viaje, cuando se calcula la distancia recorrida, entonces corresponde a la suma de segmentos entre posiciones válidas consecutivas y no a la distancia directa origen–destino; las posiciones inválidas o filtradas no contribuyen al cálculo.
- **CA-034. Asociación dispositivo-vehículo** (`US-036, RF-100, RN-038, RN-062`): Dado un smartphone registrado, cuando un administrador lo asocia a un vehículo, entonces las tramas del dispositivo se atribuyen a ese vehículo y no a otro.
- **CA-035. Detección de silencio del dispositivo** (`US-039, RF-101, RF-057`): Dado un dispositivo que dejó de reportar, cuando transcurre el intervalo configurado sin posiciones, entonces el sistema registra el hueco de telemetría (KPI-08) y genera el evento/alerta correspondiente.
- **CA-036. Ingesta idempotente** (`US-040, RF-102, RN-066`): Dado que un dispositivo retransmite un lote de posiciones ya recibidas (misma clave `deviceId + timestamp`), cuando el sistema las procesa, entonces no genera nuevas filas ni efectos derivados y las posiciones nuevas del lote se ordenan por timestamp de adquisición.
- **CA-037. Autenticación de dispositivo** (`RF-103, RNF-068`): Dado un cliente móvil con credencial `X-Device-Key` válida, cuando envía posiciones, entonces el sistema las acepta; con credencial revocada o inválida, las rechaza con error de autenticación y registra el intento.
- **CA-038. Filtrado configurable** (`RF-105, RN-065`): Dado que un administrador ajusta los umbrales de precisión/velocidad/salto, cuando llegan posiciones que exceden los umbrales, entonces se clasifican `FILTRADA` según la configuración vigente, sin modificar código.
- **CA-039. Desviación planificada vs. real** (`US-041, RF-106`): Dado un viaje con distancia planificada registrada y posiciones válidas suficientes, cuando se consulta el viaje, entonces se muestran distancia real, distancia planificada y desviación (km y %).