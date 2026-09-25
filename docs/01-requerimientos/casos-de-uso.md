# Casos de Uso

> Formato: actor principal, objetivo, precondiciones, flujo principal, flujos alternativos, postcondición y requisitos relacionados.

## UC-001. Autenticar usuario

- **Actor principal:** Usuario
- **Objetivo:** acceder al sistema con credenciales.
- **Precondiciones:** usuario registrado y activo.
- **Flujo principal:** introducir credenciales → validar → verificar activo → identificar rol y permisos → crear sesión → mostrar panel.
- **Flujos alternativos:** credenciales incorrectas; usuario desactivado; cuenta bloqueada; error temporal.
- **Postcondición:** usuario autenticado o informado del rechazo.
- **Requisitos:** RF-001, RF-002, RF-003, RF-005, RF-006.

## UC-002. Gestionar vehículos

- **Actor principal:** Administrador de Flota
- **Objetivo:** registrar y mantener vehículos.
- **Precondiciones:** permisos de administración de vehículos.
- **Flujo principal:** acceder al módulo → mostrar flota → crear/editar → solicitar datos → validar → registrar/actualizar → auditar.
- **Requisitos:** RF-008 a RF-014, RF-084 a RF-085.

## UC-003. Gestionar conductores

- **Actor principal:** Administrador de Flota
- **Objetivo:** mantener el registro de conductores.
- **Flujo principal:** acceder → consultar → crear/editar → capturar datos → validar → registrar.
- **Requisitos:** RF-016, RF-017, RF-018.

## UC-004. Programar viaje

- **Actor principal:** Administrador de Flota / Coordinador Logístico
- **Objetivo:** crear un viaje y asignar recursos.
- **Precondiciones:** vehículo disponible; conductor habilitado cuando aplique.
- **Flujo principal:** crear viaje → origen/destino → fecha → flete bruto → vehículo → conductor → validar disponibilidad → crear en `PROGRAMADO` → registrar asociaciones.
- **Requisitos:** RF-019 a RF-021, RF-025.

## UC-005. Iniciar viaje

- **Actor principal:** Administrador de Flota / Coordinador Logístico
- **Objetivo:** poner un viaje en operación.
- **Precondiciones:** viaje programado; vehículo disponible; conductor habilitado.
- **Flujo principal:** seleccionar viaje → solicitar inicio → validar → viaje `EN_CURSO` → vehículo `EN_RUTA` → registrar fecha/hora de inicio.
- **Requisitos:** RF-022, RF-023.

## UC-006. Finalizar viaje

- **Actor principal:** Administrador de Flota / Coordinador Logístico
- **Objetivo:** finalizar la operación.
- **Flujo principal:** seleccionar viaje activo → solicitar finalización → validar → registrar km final → viaje `FINALIZADO` → actualizar estado del vehículo → actualizar indicadores.
- **Requisitos:** RF-023, RF-039 a RF-044.

## UC-007. Registrar gasto de viaje

- **Actor principal:** Operador (operador) / Administrador (admin)
- **Objetivo:** registrar un gasto de viaje.
- **Flujo principal:** seleccionar viaje → categoría → valor → fecha/descripción → evidencia → validar → guardar → recalcular indicadores.
- **Requisitos:** RF-028 a RF-033, RF-044.

## UC-008. Registrar y distribuir gasto fijo

- **Actor principal:** Operador (operador) / Administrador (admin)
- **Objetivo:** registrar y distribuir un gasto fijo.
- **Flujo principal:** registrar gasto fijo → configurar monto/periodicidad/vigencia → validar → calcular distribución → asignar valores a viajes → actualizar indicadores.
- **Requisitos:** RF-034 a RF-038.

## UC-009. Consultar rentabilidad de viaje

- **Actor principal:** Operador (operador) / Administrador (admin)
- **Objetivo:** conocer el resultado económico.
- **Flujo principal:** seleccionar viaje → recuperar ingresos → gastos variables → gastos fijos imputados → costo total → margen neto → costo/ingreso por km cuando exista km válido → mostrar.
- **Requisitos:** RF-039 a RF-044.

## UC-010. Recibir y procesar telemetría

- **Actor principal:** Dispositivo de telemetría (MVP: smartphone del conductor — ADR-011, aprobada) / Plataforma de integración
- **Objetivo:** incorporar información de vehículos.
- **Flujo:** recibir mensaje (POST /api/v1/telemetry/positions, credencial X-Device-Key — RF-103) → identificar dispositivo → identificar vehículo → validar estrictamente (RF-104) → deduplicar (RF-102, RN-066) → filtrar posiciones (RF-105, RN-059/060) → almacenar → actualizar posición → actualizar kilometraje → generar eventos/alertas cuando apliquen.
- **Requisitos:** RF-045 a RF-052, RF-095 a RF-107.

## UC-017. Transmitir posición automáticamente (ADR-011)

- **Actor principal:** Dispositivo de telemetría móvil (smartphone — app propietaria React Native + Traccar Client SDK)
- **Objetivo:** transmitir posiciones de forma automática, sin intervención del conductor, a la frecuencia nominal de 30 segundos.
- **Precondiciones:** dispositivo asociado a un vehículo (UC-018) y con credencial de dispositivo válida (RF-103); aplicación de rastreo activa y con permisos de ubicación y segundo plano.
- **Flujo principal:** adquirir posición por GPS/GNSS → transmitir mediante OsmAnd HTTPS (`GET /api/v1/telemetry/osmand`) usando la clave opaca como `id` → 200 confirmado → continuar con intervalo nominal de 30 s.
- **Flujos alternativos:** sin conectividad → buffer local del SDK y retransmisión idempotente al reconectar (RF-102); GPS sin señal → no se transmite posición; app detenida → el sistema detecta silencio (RF-101).
- **Postcondición:** mensaje procesado transaccionalmente; posición persistida si está asociada y supera calidad.
- **Requisitos:** RF-045, RF-047, RF-048, RF-095, RF-096, RF-102, RF-103, RF-104; RNF-063, RNF-064, RNF-066, RNF-067.

## UC-018. Asociar dispositivo móvil a vehículo (ADR-011)

- **Actor principal:** Administrador de Flota
- **Objetivo:** vincular el smartphone del conductor con un vehículo para recibir su ubicación automáticamente.
- **Precondiciones:** dispositivo registrado (RF-088) con `tipo_fuente = MOBILE_GPS`.
- **Flujo principal:** seleccionar dispositivo → seleccionar vehículo → validar RN-038/RN-062 (un dispositivo ↔ un vehículo) → registrar asociación → auditar (RF-107).
- **Flujos alternativos:** dispositivo ya asociado → reasignación con cierre de la asociación anterior; vehículo con viaje activo → confirmación explícita y auditoría (RN-064).
- **Postcondición:** las tramas del dispositivo se atribuyen al vehículo.
- **Requisitos:** RF-046, RF-088, RF-100, RF-107.

## UC-019. Registrar ruta del viaje (ADR-011)

- **Actor principal:** Sistema (automático)
- **Objetivo:** registrar la ruta recorrida como secuencia temporal de posiciones válidas.
- **Precondiciones:** viaje `EN_CURSO`; dispositivo transmitiendo.
- **Flujo principal:** recibir posiciones válidas → filtrar (RN-059/060) → persistir secuencia ordenada por `t_dispositivo` → mantener última posición válida (RN-044).
- **Flujos alternativos:** huecos de telemetría → registrar intervalos sin cobertura (KPI-08) y evento de silencio (RF-101).
- **Postcondición:** ruta reconstruible para el periodo del viaje.
- **Requisitos:** RF-047, RF-058, RF-097.

## UC-020. Calcular distancia recorrida (ADR-011)

- **Actor principal:** Sistema (automático)
- **Objetivo:** calcular la distancia recorrida a partir de posiciones.
- **Precondiciones:** existe secuencia de posiciones válidas del viaje.
- **Flujo principal:** tomar posiciones válidas consecutivas (RN-060) → sumar distancias entre segmentos (P1 → P2 → … → Pn, RN-061) → registrar distancia del viaje.
- **Flujos alternativos:** menos de dos posiciones válidas → distancia no calculable; marcadores indicativos según RN-037.
- **Postcondición:** distancia real recorrida disponible para indicadores financieros; registrada como concepto independiente de la distancia planificada (RF-106).
- **Requisitos:** RF-098, RF-105, RF-106, RF-059.

## UC-021. Detectar parada (ADR-011)

- **Actor principal:** Sistema (automático)
- **Objetivo:** determinar el estado de movimiento o parada del vehículo.
- **Precondiciones:** telemetría activa.
- **Flujo principal:** evaluar velocidad y variación de posición → clasificar movimiento/parada → actualizar estado visible.
- **Flujos alternativos:** precisión GPS insuficiente → estado dudoso, no se actualiza; hueco de telemetría → estado queda en última información conocida.
- **Postcondición:** estado movimiento/parada disponible en monitoreo.
- **Requisitos:** RF-099, RF-055.

## UC-022. Consultar ruta histórica (ADR-011)

- **Actor principal:** Administrador de Flota / Operador
- **Objetivo:** consultar el recorrido histórico de un vehículo por periodo.
- **Flujo principal:** seleccionar vehículo → definir periodo → consultar posiciones válidas → visualizar ruta reconstruida y distancia.
- **Flujos alternativos:** sin posiciones en el periodo → informar sin datos; huecos → mostrar cobertura parcial.
- **Postcondición:** ruta y distancia presentadas al usuario.
- **Requisitos:** RF-058, RF-059, RF-097, RF-098.

## UC-011. Monitorear flota en tiempo real

- **Actor principal:** Administrador de Flota / Coordinador Logístico
- **Objetivo:** visualizar la situación actual.
- **Flujo:** acceder al mapa → mostrar vehículos con posición y estado → actualizar posición al recibir telemetría → identificar sin comunicación.
- **Requisitos:** RF-053 a RF-057, RF-079 a RF-083.

## UC-012. Gestionar mantenimiento preventivo

- **Actor principal:** Encargado de Mantenimiento (o Administrador de Flota por RN-005)
- **Objetivo:** configurar, controlar y registrar mantenimientos.
- **Flujo:** seleccionar vehículo → configurar plan → definir condición km/tiempo → calcular próximo → monitorear → alertar próximo/vencido → registrar mantenimiento → actualizar próximo ciclo → conservar historial.
- **Requisitos:** RF-061 a RF-068.

## UC-013. Gestionar alertas

- **Actor principal:** Usuario autorizado
- **Objetivo:** consultar y gestionar alertas.
- **Flujo:** generar alerta → consultar → seleccionar → revisar → atender/descartar → registrar acción.
- **Requisitos:** RF-069 a RF-071.

## UC-014. Generar reportes

- **Actor principal:** Usuario autorizado
- **Objetivo:** consultar información consolidada.
- **Flujo:** seleccionar reporte → filtros → consultar datos → procesar → mostrar → exportar.
- **Requisitos:** RF-072 a RF-078.

## UC-015. Consultar dashboard

- **Actor principal:** Usuario autorizado
- **Objetivo:** obtener una visión general.
- **Flujo:** ingresar al dashboard → obtener flota → finanzas → mantenimiento → telemetría → presentar indicadores.
- **Requisitos:** RF-079 a RF-083.

## UC-016. Consultar auditoría

- **Actor principal:** Usuario administrador autorizado
- **Objetivo:** consultar acciones registradas.
- **Flujo:** acceder a auditoría → definir filtros → consultar → mostrar usuario/fecha/operación/recurso → consultar detalle permitido.
- **Requisitos:** RF-007, RF-084, RF-085.
