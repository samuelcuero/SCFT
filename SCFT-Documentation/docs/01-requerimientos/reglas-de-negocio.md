# Reglas de Negocio

## Usuarios, roles y auditoria

- **RN-001. Identificacion unica de usuario:** cada usuario tiene un identificador unico.
- **RN-002. Usuario activo:** solo usuarios activos pueden autenticarse y usar el sistema.
- **RN-003. Control por permisos:** un usuario solo ejecuta operaciones autorizadas por su rol.
- **RN-004. Roles:** exactamente tres roles de usuario — `ADMIN_FLOTA` (admin), `OPERADOR_DESPACHO` (operador, incluye permisos de Mantenimiento y Finanzas), `MECANICO_TALLER` (mecanico, opcional). El Conductor NO es rol de usuario; es entidad de dominio gestionada por el Administrador.
- **RN-005. Responsable de mantenimiento:** si no existe Encargado de Mantenimiento, el Administrador de Flota asume sus funciones.
- **RN-006. Auditoria:** toda operacion critica identifica usuario, fecha y hora.

## Vehiculos y conductores

- **RN-063. Identificacion unica del vehiculo:** cada vehiculo tiene identificador interno y placa identificadora. (Renumerado desde el segundo RN-006 original; antes figuraba como RN-057, identificador que colisionaba con la regla de fuente oficial de kilometraje.)
- **RN-007. Placa no duplicada:** no existen dos vehiculos activos con la misma placa en una organizacion.
- **RN-008. Estado unico:** un vehiculo tiene un solo estado operativo vigente.
- **RN-009. Estados validos:** `DISPONIBLE`, `EN_RUTA`, `EN_MANTENIMIENTO`, `FUERA_SERVICIO`.
- **RN-010. En mantenimiento:** un vehiculo en mantenimiento no se asigna a un nuevo viaje.
- **RN-011. Fuera de servicio:** un vehiculo fuera de servicio no se asigna a un nuevo viaje.
- **RN-012. En ruta:** un vehiculo en ruta no se asigna simultaneamente a otro viaje activo.
- **RN-013. Disponibilidad:** requiere estado `DISPONIBLE` y ausencia de restriccion operacional.
- **RN-014. Conductor activo:** solo un conductor habilitado y activo se asocia a un viaje.
- **RN-015. Asociacion de conductor:** un conductor no tiene multiples viajes activos cuando la configuracion no lo permite.
- **RN-016. Trazabilidad conductor-vehiculo:** la asociacion se conserva para operacion y auditoria.

## Viajes

- **RN-017. Vehiculo obligatorio:** todo viaje se asocia a un vehiculo.
- **RN-018. Conductor obligatorio:** todo viaje que requiere conductor lo tiene antes de iniciar.
- **RN-019. Inicio:** un viaje pasa a `EN_CURSO` solo con vehiculo disponible y condiciones operativas cumplidas.
- **RN-020. Estado durante viaje:** al pasar a `EN_CURSO`, el vehiculo pasa a `EN_RUTA`.
- **RN-021. Finalizacion:** solo pasa a `FINALIZADO` con las condiciones minimas de cierre operativo.
- **RN-022. Cancelacion:** un viaje cancelado no cuenta como finalizado ni genera costos futuros.
- **RN-023. Unicidad activa:** un vehiculo no tiene mas de un viaje activo simultaneamente.

## Ingresos, gastos e imputacion

- **RN-024. Ingreso:** un viaje incluido en calculos financieros tiene flete bruto.
- **RN-025. Gasto asociado:** todo gasto tiene categoria y entidad de imputacion.
- **RN-026. Variable:** combustible, peajes, viaticos y parqueaderos son variables cuando asi se configuren.
- **RN-027. Fijo:** seguros, impuestos y depreciacion son fijos cuando asi se configuren.
- **RN-028. Evidencia:** gastos sujetos a comprobacion pueden requerir evidencia según politica.
- **RN-029. Gasto valido:** valor monetario valido y no negativo; reversos requieren ajuste explicito.
- **RN-030. Regla de distribucion:** gastos fijos se distribuyen con regla configurable.
- **RN-031. Vigencia:** solo se imputa durante su periodo vigente.
- **RN-032. Metodo:** puede basarse en kilometraje, tiempo, viajes, utilizacion u otro configurado.
- **RN-033. No doble imputacion:** un componente no se imputa dos veces al mismo periodo o viaje por la misma regla.

## Rentabilidad

- **RN-034. Costo total:** gastos variables validos mas gastos fijos imputados.
- **RN-035. Margen neto:** ingreso del viaje menos costo total.
- **RN-036. Costo por kilometro:** costo total dividido por kilometraje valido.
- **RN-037. Kilometraje requerido:** sin kilometraje valido, los indicadores dependientes no son definitivos.

## Telemetria

- **RN-038. Dispositivo unico:** un dispositivo se asocia a un solo vehiculo en cada momento.
- **RN-039. Vehiculo identificado:** cada dato se asocia inequivocamente a un vehiculo.
- **RN-040. Datos validos:** solo datos que superan validacion actualizan informacion operativa.
- **RN-041. Datos invalidos:** se conservan o registran segun politica de auditoria.
- **RN-042. Duplicados:** no generan incrementos artificiales ni eventos duplicados.
- **RN-043. Fuera de secuencia:** no sobrescriben informacion mas reciente.
- **RN-044. Ultima posicion valida:** la ubicacion actual es la ultima posicion valida conocida.

## Posiciones y distancia (telemetria movil, ADR-011 — aprobada)

- **RN-059. Clasificacion de posicion:** una posicion puede ser `VALIDA`, `INVALIDA` o `FILTRADA`. Flujo: posicion GPS → ¿es valida? → si: procesar; no: descartar (registrandola segun RF-052).
- **RN-060. Exclusion del calculo:** una posicion invalida o filtrada no se usa para el calculo de distancia recorrida ni de kilometraje.
- **RN-061. Distancia por segmentos:** la distancia real recorrida no se calcula como la distancia geografica directa entre origen y destino del viaje; se calcula como la suma de las distancias entre posiciones validas consecutivas despues del filtrado correspondiente (P1 → P2 → P3 → … → Pn).
- **RN-062. Smartphone univoco:** un smartphone asociado como dispositivo de telemetria se asocia a un solo vehiculo (y cuando aplique, a un conductor) en cada momento.
- **RN-064. Asociacion con viaje activo:** la reasignacion de un dispositivo asociado a un vehiculo con viaje `EN_CURSO` requiere confirmacion explicita del operador y genera entrada de auditoria (RF-107); las posiciones ya atribuidas al viaje en curso no se reatribuyen retroactivamente.
- **RN-065. Filtros configurables:** los umbrales de filtrado de posiciones (precision maxima, velocidad maxima creible, salto maximo entre puntos consecutivos) son configuracion del sistema (RF-105); no pueden estar codificados como constantes y su cambio queda auditado.
- **RN-066. Idempotencia de ingesta:** una posicion se identifica univocamente por `deviceId + timestamp` de adquisicion; retransmisiones del mismo par no generan nuevas filas ni efectos derivados (extiende RN-042, RF-102).

## Kilometraje y conciliacion (DA-001/002)

- **RN-057. Fuente oficial:** el kilometraje oficial de un vehiculo proviene de la fuente con mayor prioridad (menor valor numerico).
- **RN-058. Conciliacion:** toda discrepancia entre fuentes se registra con justificacion, resolucion y trazabilidad.

## Mantenimiento y alertas

- **RN-045. Plan:** se asocia a vehiculo o categoria configurada.
- **RN-046. Condiciones:** depende de kilometraje, tiempo o ambos.
- **RN-047. Condicion mas restrictiva:** vence cuando se cumple primero cualquiera de las condiciones.
- **RN-048. Alerta preventiva:** se genera dentro del umbral configurado.
- **RN-049. Vencido:** permanece vencido hasta registrar la accion correspondiente.
- **RN-050. Historial:** un mantenimiento no elimina historicos anteriores.
- **RN-051. Estados de alerta:** `PENDIENTE`, `ATENDIDA`, `DESCARTADA`.
- **RN-052. Unicidad de alerta:** una condicion activa no genera alertas duplicadas indefinidamente.
- **RN-053. Atencion:** conserva historial de generacion y atencion.

## Cierre financiero (DA-008/009 — resueltas por ADR-010)

- **RN-054. Cierre:** un viaje se cierra financieramente **solo por accion manual** del operador (`OPERADOR_DESPACHO` o `ADMIN_FLOTA`), y unicamente si se cumplen TODAS las condiciones: (a) estado = `FINALIZADO`; (b) `km_final` ≥ `km_inicial` validado; (c) flete bruto > 0 registrado; (d) gastos variables en estado `REGISTRADO` (no `ANULADO`); (e) imputaciones de gastos fijos del periodo ejecutadas. Al cerrar se registra snapshot de indicadores y kilometraje (`cierres_financieros`). No existe cierre automatico por tiempo.
- **RN-055. Post-cierre:** registros cerrados no se modifican sin autorizacion explicita y trazabilidad completa. Matriz de autorizacion: flete bruto requiere doble aprobacion `OPERADOR_DESPACHO` + `ADMIN_FLOTA`; gasto variable e imputacion requieren `OPERADOR_DESPACHO`; correccion de kilometraje requiere `ADMIN_FLOTA` + evidencia fisica. Toda modificacion queda en `reaperturas_autorizadas` (ADMIN_FLOTA y OPERADOR_DESPACHO absorben funciones financieras, D-T07).
- **RN-056. Recalculo:** una modificacion autorizada (reapertura) recalcula automaticamente todos los indicadores afectados y genera entrada de auditoria con motivo y campos modificados. La reapertura no tiene ventana de caducidad.
