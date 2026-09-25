# SRS — Especificacion de Requerimientos del SCTF

**Producto:** Sistema de Control y Telemetria de Flotas (SCTF)  
**Version:** 1.1 modularizada  
**Estado:** Finalizado (v2.0)  
**Fuente original:** `requerimientos.tex`

## 1. Proposito

El SRS consolida requisitos funcionales, requisitos no funcionales, reglas de
negocio, casos de uso, historias de usuario y criterios de aceptacion. Su objetivo
es establecer una base verificable para el diseño y la implementacion.

## 2. Alcance funcional

La V1 cubre acceso, flota, conductores, viajes, ingresos, gastos variables y
fijos, rentabilidad, telemetria (fuente MVP: GPS/GNSS del smartphone del
conductor, ADR-011 — arquitectura adoptada con VT-TELE-001 pendiente, con app propietaria
React Native + Traccar Client SDK y frecuencia nominal de 30 s), monitoreo,
mantenimiento preventivo, alertas, reportes, dashboard, auditoria y configuracion.

La optimizacion de rutas por IA, los sensores avanzados de carga, la instalacion
de GPS dedicado, la lectura de CAN Bus y la app movil de gestion para conductores
quedan fuera de V1. La interfaz de gestion sera web responsive; la app movil del
MVP es un agente de rastreo minimalista (no una interfaz de usuario del sistema
para el conductor).

## 3. Estructura modular

| Documento | Contenido |
|---|---|
| [requisitos-funcionales.md](requisitos-funcionales.md) | `RF-001` a `RF-107` |
| [requisitos-no-funcionales.md](requisitos-no-funcionales.md) | `RNF-001` a `RNF-068` |
| [reglas-de-negocio.md](reglas-de-negocio.md) | `RN-001` a `RN-066` |
| [casos-de-uso.md](casos-de-uso.md) | `UC-001` a `UC-022` |
| [historias-de-usuario.md](historias-de-usuario.md) | `US-001` a `US-041` |
| [criterios-de-aceptacion.md](criterios-de-aceptacion.md) | `CA-001` a `CA-039` |
| [matriz-trazabilidad.md](matriz-trazabilidad.md) | RF/RN/UC/US/CA y artefactos posteriores |

## 4. Principio de consistencia

Viajes, kilometraje, gastos, telemetria y mantenimiento deben utilizar datos
consistentes y trazables. Ningun indicador financiero que dependa de datos
incompletos o invalidos debe presentarse como definitivo sin informar la
condicion.

## 5. Priorizacion y decisiones abiertas

La prioridad MoSCoW definitiva requiere validacion de stakeholders. Las decisiones
de negocio abiertas son: metodo de imputacion (`DA-003`), capacidad (`DA-005`) y
retencion (`DA-007`). Resueltas: `DA-004` (frecuencia nominal de telemetria:
**30 segundos**, prueba de campo VT-TELE-001), `DA-012` (cliente movil: app
propietaria **React Native + Traccar Client SDK** con ingesta directa),
`DA-001/002` (fuente y conciliacion de kilometraje) y `DA-008/009` (cierre
financiero y correcciones post-cierre). Se detallan en
`02-analisis/decisiones-pendientes.md` cuando se complete la siguiente fase.
