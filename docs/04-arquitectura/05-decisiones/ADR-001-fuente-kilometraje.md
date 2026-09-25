# ADR-001 — Fuente oficial del kilometraje

- **ID:** ADR-001
- **Fecha:** 2026-08-24 (Actualizado: 2026-08-28 — decisión formalizada tras aprobación de arquitectura MVP, ver ADR-011)
- **Estado:** ✅ Aceptada
- **Contexto de origen:** `domain-model.md` §16, R-001, RF-049/050, ADR-011, prueba de campo VT-TELE-001

## Contexto

El kilometraje alimenta tres dominios (mantenimiento, costo/km, ingreso/km). Existen hasta cuatro fuentes posibles y pueden discrepar:

```
Odómetro físico ──┐
GPS calculado ────┤── ¿cuál es la verdad?
Reportado por ────┤   dispositivo
Híbrido/concil. ──┘
```

## Opciones

| Opción | Pros | Contras |
|--------|------|---------|
| A. Odómetro físico | Legalmente reconocido; exacto al desgaste | Carga manual; latencia; error humano |
| B. Reportado por dispositivo | Automático; sin fricción operativa | Calibración varía por fabricante; puede no venir (RF-049 “cuando lo proporcione”) |
| C. Calculado por posiciones | Siempre disponible | Deriva por pérdida de señal/rutas; sobreestima/subestima |
| D. Híbrido con conciliación | Robustez; detecta manipulación | Complejidad: reglas de conciliación (DA-002) |

## Decisión

**D — Híbrida jerárquica (aprobada):** odómetro físico como **ancla** en altas y correcciones autorizadas; entre anclas, el kilometraje operativo oficial se calcula por **sumatoria de segmentos GPS** sobre posiciones válidas y filtradas:

$$D = \sum_{i=1}^{n-1} d(P_i, P_{i+1})$$

donde `d(Pi, Pi+1)` es la distancia Haversine entre posiciones consecutivas que hayan superado los filtros de calidad (RN-059/060/061), y `n` es el número de posiciones válidas del trayecto.

### Conceptos de distancia diferenciados

Se formalizan **dos conceptos de distancia independientes** en el modelo de datos:

| Concepto | Fuente | Uso |
|---|---|---|
| **Distancia planificada** | Servicio de routing (por definir, Fase futura) | Planificación del viaje, comparación operativa |
| **Distancia real** | Sumatoria de segmentos GPS filtrados (fórmula anterior) | Odómetro del sistema, imputación financiera, mantenimiento, KPIs |

Esto habilita KPIs de desviación (km y %) entre lo planificado y lo real.

### Parámetros de filtrado configurables

Los criterios de descarte de posiciones deben ser **configuración del sistema** (no constantes de código):

- Precisión máxima aceptable (`accuracy` > umbral → descarte; candidato inicial: 50 m).
- Velocidad máxima creíble entre puntos consecutivos (candidato inicial: 160 km/h).
- Salto máximo entre posiciones consecutivas (distancia/tiempo inverosímil → descarte).

## Consecuencias

- `vehiculos.odometro_actual_km` solo es escrito por el worker de telemetría o corrección auditada.
- Se necesita tabla/regla de conciliación si |físico − sistema| > umbral → alerta.
- Impacta schema (`schema.md` §6) y pruebas unitarias §3.2.

## Notas de decisión pendientes

Definir umbral de salto válido por trama, umbral de discrepancia física-sistema, y quién autoriza correcciones manuales (relacionado DA-009).

## Nota MVP — fuente móvil (ADR-011, ejecución práctica)

Con la decisión de ADR-011 (smartphone como fuente de telemetría del MVP,
**adoptada; VT-TELE-001 pendiente**), el dispositivo **no reporta odómetro**
(`odometro_reportado_km` vacío): la opción B ("Reportado por dispositivo") queda
**sin fuente real durante el MVP**.

En consecuencia, entre anclas físicas el kilometraje operativo oficial dependerá
**de facto** del cálculo por posiciones (opción C — fórmula de sumatoria de
segmentos sobre posiciones válidas consecutivas filtradas — RN-061), elevando la importancia de:
- calidad y continuidad de las posiciones (R-013..R-021),
- las reglas de filtrado configurables (RN-059/060),
- las anclas de odómetro físico para corrección de deriva.

La decisión jerárquica no cambia, pero la ejecución práctica del MVP operará
casi exclusivamente con la fuente GPS_CALCULADO.
