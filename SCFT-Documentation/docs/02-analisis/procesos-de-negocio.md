# Procesos de Negocio

## Macroproceso operativo

```
SOLICITUD / PLANIFICACIÓN → CREAR VIAJE → SELECCIONAR VEHÍCULO →
SELECCIONAR CONDUCTOR → ASIGNAR DISPOSITIVO MÓVIL → PROGRAMAR VIAJE →
INICIAR VIAJE → VEHÍCULO EN RUTA → CAPTURA GPS AUTOMÁTICA (SMARTPHONE) →
TRANSMISIÓN → PROCESAMIENTO → PERSISTENCIA → TELEMETRÍA ACTIVA →
REGISTRO DE GASTOS → FINALIZAR VIAJE → CONSOLIDAR KILOMETRAJE →
IMPUTAR COSTOS FIJOS → CALCULAR RENTABILIDAD → CIERRE FINANCIERO
```

> **Fuente de telemetría (ADR-011 — arquitectura aprobada tras VT-TELE-001):**
> en el MVP la captura de posiciones la realiza el GPS/GNSS del smartphone del
> conductor, mediante la app propietaria **React Native + Traccar Client SDK**,
> de forma automática, en segundo plano y a frecuencia nominal de **30 segundos**
> (DA-004 resuelta). El conductor no interviene en la telemetría:

```
CONDUCTOR
    ↓ conduce
SMARTPHONE (app SCTF Mobile + Traccar Client SDK)
    ↓ GPS/GNSS automático, cada 30 s
TELEMETRÍA SCTF (POST /api/v1/telemetry/positions, X-Device-Key)
```

## Planificación de viaje

- **Entrada:** origen, destino, fecha, vehículo requerido, conductor, dispositivo
  móvil, valor esperado del flete.
- **Flujo:** crear viaje → consultar disponibilidad → seleccionar vehículo →
  validar estado → seleccionar conductor → validar conductor → asignar
  dispositivo móvil al vehículo (UC-018, RN-038/RN-062) → registrar valor del
  flete → programar.
- **Salida:** viaje en `PROGRAMADO` con smartphone-conductor-vehículo asociados.

## Inicio de viaje

Viaje `PROGRAMADO` → validar vehículo → validar conductor → validar dispositivo
móvil asociado y transmitiendo → registrar inicio → registrar kilometraje inicial
→ viaje `EN_CURSO` → vehículo `EN_RUTA`. La transición se registra en auditoría.
Desde este momento la captura de posiciones es automática (ADR-011).

## Ejecución del viaje

Durante la operación, el viaje en curso mantiene relación con:
- **Telemetría**: captura GPS automática por el smartphone → transmisión →
  procesamiento → persistencia → seguimiento (posición y kilometraje).
- **Gastos**: combustible, peajes, viáticos, parqueaderos.
- **Estado**: vehículo `EN_RUTA`.

## Monitoreo geográfico

`Smartphone (GPS/GNSS automático, 30 s) → Mensaje → Validación → Identificación del
vehículo → Nueva posición → Persistencia → Mapa` con SLA de latencia p95 < 5 s
(ADR-009). La ubicación actual es siempre la última posición válida conocida. Al
superar el umbral sin comunicación: vehículo sin comunicación → alerta. Los huecos
de telemetría (intervalos sin posiciones válidas) se registran para su medición
(KPI-08) y detección de silencio del dispositivo (RF-101).

## Procesamiento de telemetría

Pipeline: ingesta autenticada (X-Device-Key, RF-103) → validación estricta (RF-104)
→ idempotencia (`deviceId + timestamp`, RF-102/RN-066) → cola Redis/BullMQ → worker
de filtrado (criterios configurables: precisión, velocidad creíble, salto máximo —
RF-105/RN-065) → cálculo de distancia incremental → persistencia (TimescaleDB).

El sistema diferencia: mensaje válido, duplicado, inválido, fuera de secuencia y
atrasado (ver `riesgos.md` y glosario §5). Cada posición resultante se clasifica
como `VALIDA`, `INVALIDA` o `FILTRADA` (RN-059): solo las `VALIDA` contribuyen a
distancia, kilometraje y ruta (RN-060). Los lotes retransmitidos tras una
desconexión se procesan en orden temporal de adquisición (RNF-064).

La distancia real recorrida se calcula como suma de segmentos entre posiciones
válidas consecutivas (RN-061), nunca como distancia directa origen–destino; se
registra como concepto independiente de la distancia planificada (RF-106).

## Registro de gastos

Seleccionar viaje → categoría → valor → fecha → descripción → evidencia (si aplica)
→ validar → guardar → recalcular indicadores. Los gastos quedan ligados a su origen y
usuario registrador.

## Cierre operativo del viaje

Viaje `EN_CURSO` → registrar información final → registrar kilometraje final →
verificar gastos → validar información → finalizar viaje. Posteriormente: viaje
`FINALIZADO` → consolidación financiera → imputación de gastos fijos → rentabilidad.

> **Distinción clave:** el cierre operativo y el cierre financiero son conceptos
> diferentes (ver `decisiones-pendientes.md`, DA-008).

## Cierre financiero

Viaje `FINALIZADO` → validar ingreso → validar gastos variables → calcular gastos
fijos imputados → calcular costo total → calcular margen → calcular indicadores por
km → cerrar financieramente. La modificación posterior debe controlarse y auditarse.

## Mantenimiento preventivo

Kilometraje actual + tiempo transcurrido → evaluar plan → ¿se aproxima? (no →
continuar; sí → alerta preventiva) → ¿se venció? (no → continuar; sí → alerta
vencida) → registrar mantenimiento → actualizar siguiente ciclo.

## Generación de reportes

Usuario → seleccionar reporte → filtros → consulta → procesamiento → resultado →
visualización → exportación. Reportes iniciales: estado de flota, financiero por
viaje, por vehículo, mantenimiento y kilometraje.
