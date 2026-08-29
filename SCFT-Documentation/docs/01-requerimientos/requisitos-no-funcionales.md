# Requisitos No Funcionales

> Los valores de capacidad, RPO, RTO y latencia de mapa que figuran como pendientes deben cerrarse antes del despliegue productivo.

## Rendimiento y disponibilidad

- **RNF-001. Tiempo de respuesta:** consultas principales con objetivo máximo de 2 segundos en condiciones normales.
- **RNF-002. Consultas complejas:** mostrar procesamiento cuando superen el objetivo normal.
- **RNF-003. Procesamiento de telemetria:** procesar mensajes sin bloquear operaciones de usuarios.
- **RNF-004. Actualizacion de ubicacion:** reflejar posiciones validas en API/mapa con latencia p95 < 5 s desde la recepcion en ingesta (SLA definido en ADR-009; verificacion PERF-04).
- **RNF-005. Concurrencia:** soportar usuarios y dispositivos definidos para capacidad inicial sin degradar el servicio.
- **RNF-006. Disponibilidad del sistema:** objetivo minimo de 99,5% en produccion.
- **RNF-007. Disponibilidad de recepcion IoT:** objetivo minimo de 99,5%.
- **RNF-008. Recuperacion ante fallos:** restablecer servicio dentro del tiempo objetivo definido.
- **RNF-009. Continuidad de datos:** no perder telemetria confirmada como almacenada.

## Seguridad

- **RNF-010. Autenticacion segura:** proteger autenticacion contra accesos no autorizados.
- **RNF-011. Autorizacion:** aplicar control basado en roles y permisos.
- **RNF-012. Credenciales:** no almacenar credenciales en texto plano.
- **RNF-013. Datos en transito:** proteger comunicaciones entre clientes, servicios, terceros y dispositivos cuando la arquitectura lo permita.
- **RNF-014. Datos sensibles:** protegerlos durante almacenamiento y procesamiento.
- **RNF-015. Sesiones:** controlar creacion, expiracion y finalizacion.
- **RNF-016. Auditoria de seguridad:** registrar acciones criticas de usuarios, permisos, finanzas y configuracion.

## Integridad y trazabilidad

- **RNF-017. Integridad de datos:** mantener integridad referencial entre vehiculos, viajes, conductores, gastos, telemetria y mantenimientos.
- **RNF-018. Consistencia financiera:** permitir reconstruir costos, margen y rentabilidad desde registros almacenados.
- **RNF-019. Identificadores unicos:** entidades principales con identificadores unicos.
- **RNF-020. Trazabilidad:** conservar origen, fechas y responsable cuando corresponda.
- **RNF-021. Control de duplicados:** detectar o prevenir duplicados que comprometan la operacion.

## Escalabilidad y fiabilidad

- **RNF-022. Crecimiento de flota:** crecer en vehiculos y dispositivos sin reconstruir el sistema.
- **RNF-023. Crecimiento de informacion:** soportar historial creciente de posiciones, viajes, gastos y mantenimientos.
- **RNF-024. Procesamiento escalable:** ampliar capacidad de telemetria según crecimiento.
- **RNF-025. Datos imperfectos:** manejar mensajes incompletos, retrasados, duplicados o invalidos sin afectar datos validos.
- **RNF-026. Manejo de errores:** gestionar errores sin exponer datos sensibles.
- **RNF-027. Recuperacion de procesamiento:** permitir reintento o tratamiento posterior de mensajes no procesables temporalmente.

## Mantenibilidad y usabilidad

- **RNF-028. Modularidad:** organizar el software en modulos con responsabilidades claras.
- **RNF-029. Separacion:** separar presentacion, negocio, persistencia e integracion IoT.
- **RNF-030. Documentacion tecnica:** documentar componentes principales.
- **RNF-031. Decisiones:** documentar decisiones arquitectonicas relevantes.
- **RNF-032. Pruebas automatizadas:** cubrir funcionalidades criticas.
- **RNF-033. Interfaz consistente:** mantener patrones visuales e interactivos consistentes.
- **RNF-034. Navegacion:** ofrecer navegacion clara y predecible.
- **RNF-035. Mensajes de error:** explicar el problema y, cuando sea posible, la accion correctiva.
- **RNF-036. Interfaz adaptable:** adaptarse a los tamaños de pantalla objetivo de V1.

## Accesibilidad y compatibilidad

- **RNF-037. Accesibilidad basica:** utilizar contraste, etiquetas, estados visuales e interaccion accesible.
- **RNF-038. No depender del color:** la informacion critica no se comunicara solo con color.
- **RNF-039. Navegadores:** funcionar en versiones soportadas oficialmente.
- **RNF-040. Dispositivos:** ser utilizable desde computadores y moviles mediante navegador web.

## Backup, observabilidad e interoperabilidad

- **RNF-041. Copias de seguridad:** ejecutar backups de informacion critica con periodicidad definida.
- **RNF-042. Restauracion:** disponer de procedimiento documentado de restauracion.
- **RNF-043. Pruebas de recuperacion:** verificar backups mediante restauraciones controladas periodicas.
- **RNF-044. RPO/RTO:** definir ambos antes del despliegue productivo.
- **RNF-045. Eventos:** registrar eventos de aplicacion, integracion y errores.
- **RNF-046. Monitoreo:** monitorizar disponibilidad, rendimiento y componentes criticos.
- **RNF-047. Alertas operativas:** alertar caidas, fallos repetidos y perdida de componentes esenciales.
- **RNF-048. Correlacion:** identificar solicitudes para rastrear problemas entre componentes.
- **RNF-049. Dispositivos:** integrar dispositivos de telemetria (fuente MVP: GPS del smartphone, ADR-011) mediante interfaz o protocolo definido.
- **RNF-050. APIs:** documentar interfaces con formatos estructurados y consistentes.
- **RNF-051. Independencia de proveedor:** minimizar acoplamiento con un fabricante GPS.

## Configuracion, despliegue y calidad

- **RNF-052. Parametros configurables:** cambiar parametros operativos sin modificar codigo cuando sea viable.
- **RNF-053. Configuracion por entorno:** separar desarrollo, pruebas y produccion.
- **RNF-054. Registro de cambios:** hacer trazables cambios sobre informacion critica.
- **RNF-055. Integridad del historial:** impedir que roles operativos modifiquen auditoria.
- **RNF-056. Reproducibilidad:** desplegar mediante procedimiento documentado y reproducible.
- **RNF-057. Configuracion externa:** gestionar secretos y configuracion de entorno fuera del codigo.
- **RNF-058. Migraciones:** controlar cambios estructurales mediante migraciones.
- **RNF-059. Estandares:** cumplir convenciones de desarrollo.
- **RNF-060. Control de versiones:** versionar codigo y artefactos relevantes.
- **RNF-061. Revision de codigo:** revisar cambios importantes antes de integrarlos.
- **RNF-062. Cobertura:** establecer objetivo para componentes criticos antes de produccion.

## Restricciones de calidad V1

Antes del compromiso productivo deben definirse: vehiculos maximos, dispositivos
concurrentes, usuarios concurrentes, volumen diario, RPO, RTO y tiempo maximo de
actualizacion de posicion. La **frecuencia de transmision ya esta resuelta**:
nominal **30 segundos** (DA-004, ADR-011). El cierre de las demas cifras sigue el
metodo empirico de ADR-008 (PERF-01..06).

## Telemetria movil (ADR-011 — arquitectura aprobada)

- **RNF-063. Ejecucion en segundo plano:** la adquisicion de posiciones debe poder permanecer activa con la pantalla del dispositivo apagada (validado en VT-TELE-001).
- **RNF-064. Tolerancia a perdida de conectividad:** la solucion debe soportar interrupciones temporales de conectividad sin causar perdida innecesaria de posiciones ya adquiridas localmente (buffer y retransmision), procesando los lotes retransmitidos en orden temporal de adquisicion.
- **RNF-065. Latencia:** la arquitectura debe permitir recibir y procesar posiciones cercanas a tiempo real bajo condiciones normales de conectividad (criterio cuantitativo: p95 < 5 s — ADR-009).
- **RNF-066. Consumo:** la frecuencia nominal de adquisicion y transmision es de **30 segundos** (DA-004 resuelta tras VT-TELE-001), valor que equilibra resolucion de ruta, consumo de bateria y datos. Frecuencias menores (p. ej. 20 s) quedan como parametro configurable futuro, no como ajuste del MVP.
- **RNF-067. Integridad temporal:** las posiciones conservan el timestamp original de adquisicion (`t_dispositivo`, UTC) junto al de recepcion (`t_recepcion`, UTC).
- **RNF-068. Credenciales de dispositivo:** las credenciales de dispositivo (`X-Device-Key`) se almacenan de forma segura, se rotan y revocan sin afectar a otros dispositivos, y quedan auditadas sus operaciones de alta/cambio/revocacion.
