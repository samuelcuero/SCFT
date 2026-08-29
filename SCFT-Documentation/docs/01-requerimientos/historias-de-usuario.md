# Historias de Usuario

> Formato BDD corto. Cada historia se valida con criterios de aceptación en el archivo correspondiente.

## Gestión de acceso
- **US-001** Como usuario, quiero iniciar sesión con mis credenciales para acceder a funcionalidades autorizadas.
- **US-002** Como administrador, quiero administrar usuarios y roles.
- **US-003** Como administrador, quiero consultar la actividad de los usuarios.

## Gestión de flota
- **US-004** Como administrador de flota, quiero registrar vehículos.
- **US-005** Como administrador de flota, quiero consultar el estado de cada vehículo.
- **US-006** Como administrador de flota, quiero cambiar el estado de un vehículo.
- **US-007** Como coordinador logístico, quiero consultar vehículos disponibles.

## Conductores
- **US-008** Como administrador de flota, quiero registrar conductores.
- **US-009** Como coordinador logístico, quiero asociar un conductor a un viaje.

## Viajes
- **US-010** Como coordinador logístico, quiero crear un viaje.
- **US-011** Como coordinador logístico, quiero iniciar un viaje.
- **US-012** Como coordinador logístico, quiero finalizar un viaje.
- **US-013** Como coordinador logístico, quiero consultar viajes históricos.

## Finanzas
- **US-014** Como analista financiero, quiero registrar el valor del flete.
- **US-015** Como analista financiero, quiero registrar gastos variables.
- **US-016** Como analista financiero, quiero registrar gastos fijos.
- **US-017** Como analista financiero, quiero configurar la distribución de gastos fijos.
- **US-018** Como analista financiero, quiero visualizar el costo total de un viaje.
- **US-019** Como analista financiero, quiero visualizar el margen neto.
- **US-020** Como analista financiero, quiero visualizar el costo por kilómetro.

## Telemetría
- **US-021** Como administrador de flota, quiero recibir datos GPS.
- **US-022** Como administrador de flota, quiero visualizar vehículos en un mapa.
- **US-023** Como administrador de flota, quiero consultar el recorrido histórico.
- **US-024** Como administrador de flota, quiero conocer el kilometraje de los vehículos.
- **US-025** Como administrador de flota, quiero identificar vehículos sin transmisión.

## Telemetría móvil (ADR-011 — aprobada)
- **US-036** Como administrador de flota, quiero asociar un dispositivo móvil a un vehículo para recibir su ubicación automáticamente. (RF-100, RF-046, RF-107)
- **US-037** Como operador, quiero visualizar la ubicación de los vehículos activos sin solicitar actualizaciones manuales al conductor. (RF-053, RF-055, RF-095)
- **US-038** Como administrador, quiero consultar la ruta recorrida por un vehículo para analizar su operación. (RF-058, RF-097, RF-098)
- **US-039** Como sistema, quiero registrar automáticamente las posiciones del dispositivo móvil para no depender de la intervención del conductor. (RF-095, RF-096, RF-101)
- **US-040** Como sistema, quiero deduplicar y reordenar las posiciones retransmitidas tras una desconexión para que el kilometraje y la ruta no se corrompan. (RF-102, RN-066)
- **US-041** Como operador, quiero comparar la distancia planificada con la distancia real de un viaje para detectar desviaciones operativas. (RF-106)

## Mantenimiento
- **US-026** Como encargado de mantenimiento, quiero configurar planes preventivos.
- **US-027** Como encargado de mantenimiento, quiero recibir alertas antes del vencimiento.
- **US-028** Como encargado de mantenimiento, quiero saber cuándo un mantenimiento está vencido.
- **US-029** Como encargado de mantenimiento, quiero registrar mantenimientos realizados.

## Alertas, reportes
- **US-030** Como usuario autorizado, quiero consultar alertas operativas.
- **US-031** Como usuario autorizado, quiero marcar una alerta como atendida.
- **US-032** Como administrador de flota, quiero consultar el estado consolidado de la flota.
- **US-033** Como analista financiero, quiero generar reportes financieros.
- **US-034** Como encargado de mantenimiento, quiero generar reportes de mantenimiento.
- **US-035** Como usuario autorizado, quiero exportar información.