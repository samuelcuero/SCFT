# Análisis del Sistema SCTF

**Producto:** Sistema de Control y Telemetría de Flotas (SCTF)  
**Versión:** 1.0 modularizada  
**Estado:** Finalizado (v2.0)  
**Entrada:** `01-requerimientos/` y visión de producto

## 1. Propósito y contexto general

El SCTF es una plataforma web para centralizar la gestión operacional, financiera,
geográfica y de mantenimiento de flotas de transporte de carga. Su diferenciador es
integrar dos fuentes tradicionalmente separadas:

- **Operación física**: vehículos, conductores, viajes, kilometraje, mantenimiento.
- **Telemetría / Finanzas**: GPS, posición, distancia, estado / fletes, gastos
  variables y fijos, rentabilidad.

Relacionar la información operacional con la información económica produce
indicadores como costo total del viaje, costo e ingreso por kilómetro, margen neto,
margen porcentual, estado de mantenimiento y disponibilidad de la flota.

## 2. Límites del sistema

### Dentro de V1
Gestión de usuarios, vehículos, conductores, viajes, ingresos, gastos variables y
fijos, rentabilidad, integración de telemetría (fuente MVP: GPS/GNSS del
smartphone del conductor — ADR-011, arquitectura adoptada con VT-TELE-001 pendiente;
app propietaria React Native + Traccar Client SDK, frecuencia nominal 30 s),
monitoreo geográfico, histórico de telemetría, mantenimiento preventivo, alertas,
dashboards, reportes, auditoría y configuración.

### Fuera de V1
Optimización inteligente de rutas, sensores avanzados de carga (temperatura,
puertas, nivel de combustible), instalación de GPS dedicado, lectura de CAN Bus,
telemetría mecánica avanzada, facturación electrónica automatizada y aplicación
móvil de gestión para conductores (la app móvil del MVP es un agente de rastreo
minimalista, no una interfaz de usuario del sistema). La arquitectura debe
permitir evolución futura sin introducir esa complejidad en V1.

## 3. Dominios funcionales

Conceptualmente el SCTF se divide en cinco áreas con responsabilidades propias:

| Dominio | Gestiona |
|---|---|
| Operación Logística | Vehículos, conductores, disponibilidad, estados, viajes, asignaciones |
| Financiero | Ingresos, gastos variables, gastos fijos, imputaciones, costos, rentabilidad |
| Telemetría | Dispositivos, mensajes, posiciones, kilometraje, estado de comunicación, eventos |
| Mantenimiento | Planes preventivos, intervalos, kilometraje, tiempo, alertas, historial |
| Transversal | Usuarios, roles, permisos, auditoría, configuración |

Detalle de límites y ownership: ver `domain-model.md`.

## 4. Entidades principales

- **Usuario** — identificación, datos, credenciales, estado, rol/permisos.
- **Vehículo** — placa, marca, modelo, tipo, año, odómetro inicial, kilometraje acumulado y estado operativo (`DISPONIBLE`, `EN_RUTA`, `EN_MANTENIMIENTO`, `FUERA_SERVICIO`).
- **Conductor** — asociado temporalmente a un vehículo y con relación histórica al viaje.
- **Viaje** — entidad central de la operación y las finanzas; estados `PROGRAMADO`, `EN_CURSO`, `FINALIZADO`, `CANCELADO`.
- **Ingreso** — en MVP el flete bruto del viaje.
- **Gastos** — variables (combustible, peajes, viáticos, parqueaderos) y fijos (seguros, impuestos, depreciación).
- **DispositivoTelemetria** — fuente de telemetría con asociación inequívoca a un
  vehículo. Abstrae el origen (`tipo_fuente`: `MOBILE_GPS` en el MVP — el
  smartphone del conductor, **aprobado y validado en campo**; `DEDICATED_GPS`
  como evolución futura; ADR-011). Con credencial propia de dispositivo
  (`X-Device-Key` — RF-103) y asociación auditable (RF-107).
- **Posición** — observación espacial con timestamps de dispositivo y recepción
  (UTC), identificación unívoca `deviceId + timestamp` (RN-066) y campos
  normalizados (unidades SCTF, no del proveedor).
- **Kilometraje** — dato transversal (ver `domain-model.md` y `decisiones-pendientes.md`).

## 5. Rentabilidad

El sistema debe poder reconstruir el cálculo:

```
INGRESO DEL VIAJE − GASTOS VARIABLES − GASTOS FIJOS IMPUTADOS = MARGEN NETO
```

Fórmulas:

- Costo Total = Gastos Variables + Gastos Fijos Imputados
- Margen Neto = Ingreso − Costo Total
- Costo por Km = Costo Total ÷ Km Recorridos
- Ingreso por Km = Ingreso ÷ Km Recorridos
- Margen % = (Margen Neto ÷ Ingreso) × 100

Todos dependen de la calidad del kilometraje (ver `riesgos.md`, R-001).

## 6. Telemetría

Flujo conceptual: smartphone (GPS/GNSS automático, en segundo plano, cada 30 s —
ADR-011 aprobada) → mensaje → recepción → identificación → validación estricta →
deduplicación idempotente → filtrado configurable → persistencia → (posición |
kilometraje | eventos). El detalle arquitectónico está en
`04-arquitectura/04-vistas-especializadas/telemetria-architecture.md`.

Restricciones de la fuente móvil (ADR-011): presupuesto sin hardware GPS dedicado,
interacción mínima del conductor, operación en segundo plano (validada con
pantalla apagada — VT-TELE-001), dependencia de batería/conectividad y posibilidad
de huecos de telemetría (KPI-08, RF-101). Cliente móvil resuelto (DA-012): app
propietaria React Native + TypeScript con Traccar Client SDK; ingesta directa sin
Traccar Server.

## 7. Reglas de consistencia de datos

- **Vehículos**: una placa no identifica dos vehículos activos en la misma organización.
- **Viajes**: un vehículo no tiene dos viajes activos simultáneamente.
- **Estados**: un vehículo tiene un único estado operativo vigente.
- **Telemetría**: los mensajes duplicados no duplican efectos.
- **Kilometraje**: los datos inválidos no actualizan el kilometraje operativo válido.
- **Finanzas**: los indicadores son reconstruibles desde ingresos, gastos e imputaciones.
- **Mantenimiento**: el historial no se sobrescribe.

## 8. Contextos principales

`Operación Logística`, `Finanzas`, `Telemetría` y `Mantenimiento` se comunican según
límites claros; la categorización de datos (maestros, transaccionales, alta
frecuencia e históricos) orienta la futura estrategia de persistencia.

## 9. Conclusiones

El SCTF no debe tratarse como una aplicación CRUD convencional: combina transacciones
de negocio, datos de alta frecuencia, cálculos financieros, procesamiento temporal,
geolocalización, alertas e histórico. Las tres áreas técnicamente más sensibles son:

1. **Telemetría** — alta frecuencia, datos imperfectos, heterogeneidad de fabricantes.
2. **Kilometraje** — conecta telemetría, mantenimiento y rentabilidad.
3. **Finanzas** — los indicadores deben reconstruirse y auditarse.

Estas tres áreas deben recibir atención especial durante la arquitectura.

## 10. Artefactos derivados

Este análisis produce: modelo de dominio, diagramas de contexto y de procesos,
modelo conceptual de datos, matriz de riesgos y matriz de restricciones; estos
alimentan la fase de arquitectura.
