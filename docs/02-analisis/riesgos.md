# Riesgos del Producto

> Matriz y mitigaciones. Los críticos con probabilidad altas reciben mitigación
> arquitectónica visible en `04-arquitectura/`.

## Registro consolidado

| ID | Riesgo | Probabilidad | Impacto | Prioridad |
|---|---|---|---|---|
| R-001 | Kilometraje inconsistente | Alta | Crítico | Crítica |
| R-002 | Telemetría duplicada/fuera de secuencia | Alta | Alto | Alta |
| R-003 | Pérdida de conectividad | Alta | Alto | Alta |
| R-004 | Dependencia de fabricantes GPS | Alta | Alto | Alta |
| R-005 | Cálculo financiero incorrecto | Media | Crítico | Crítica |
| R-006 | Reglas financieras ambiguas | Alta | Crítico | Crítica |
| R-007 | Crecimiento del histórico GPS | Alta | Alto | Alta |
| R-008 | Pérdida de información financiera | Media | Crítico | Crítica |
| R-009 | Acceso no autorizado | Media | Crítico | Crítica |
| R-010 | Indisponibilidad | Media | Alto | Alta |
| R-011 | Dependencia cartográfica | Media | Medio/Alto | Media |
| R-012 | Volumen histórico | Alta | Medio/Alto | Alta |
| R-013 | Teléfono sin batería | Alta | Alto | Alta |
| R-014 | GPS desactivado | Media | Alto | Alta |
| R-015 | Restricción de ejecución en segundo plano | Media | Alto | Alta |
| R-016 | Pérdida de internet | Alta | Medio | Alta |
| R-017 | Precisión GPS insuficiente | Media | Medio | Media |
| R-018 | Conductor manipula/cierra la app | Media | Alto | Alta |
| R-019 | Frecuencia excesiva consume batería | Media | Medio | Media |
| R-020 | Frecuencia insuficiente genera huecos | Media | Alto | Alta |
| R-021 | Teléfono no asociado al vehículo correcto | Media | Alto | Alta |

## R-001. Inconsistencia del kilometraje
El valor reportado puede no coincidir con el odómetro físico o el calculado.
Consecuencias: costos por km incorrectos, indicadores financieros incorrectos,
alertas de mantenimiento incorrectas e historial inconsistente. **Mitigación:**
definir fuente oficial y estrategia de conciliación (DA-001/002, ADR-001).

## R-002. Datos GPS duplicados o fuera de secuencia
Provoca doble conteo, incremento artificial de kilometraje e historial incorrecto.
**Mitigación:** identificador de mensaje, timestamp, validación y control de
secuencia (RN-042/043).

## R-003. Pérdida de conectividad
Vehículos aparentemente detenidos, información desactualizada y alertas tardías.
**Mitigación:** monitoreo de última comunicación, tolerancia a mensajes atrasados y
alertas (RF-057).

## R-004. Dependencia de fabricantes GPS
Protocolos, estructuras, frecuencias e identificadores heterogéneos. **Mitigación:**
capa de integración que traduzca formatos externos a un modelo interno común
(PA-01, ACL, ADR-005).

## R-005. Cálculo financiero incorrecto
Puede provocar decisiones empresariales incorrectas. **Mitigación:** fórmulas
centralizadas, reglas de imputación explícitas, trazabilidad, auditoría, pruebas
automatizadas y cierre financiero (PA-03, ADR-002).

## R-006. Ambigüedad en la imputación de gastos fijos
Sin regla de distribución el margen no es comparable ni reproducible. **Mitigación:**
definir formalmente el método antes del desarrollo del módulo financiero (DA-003,
ADR-002).

## R-007. Crecimiento elevado del histórico GPS
**Mitigación:** política de retención, estrategia de almacenamiento, indexación,
archivado y consultas históricas (ADR-003, DA-007).

## R-008. Pérdida de información financiera
**Mitigación:** backups, transacciones, auditoría, integridad referencial y
recuperación ante desastres.

## R-009. Acceso no autorizado
**Mitigación:** autenticación, autorización por roles, mínimo privilegio, auditoría y
gestión segura de credenciales (ADR-006).

## R-010. Indisponibilidad del sistema
**Mitigación:** monitoreo, health checks, backups, recuperación y arquitectura
tolerante a fallos según necesidad.

## R-011. Dependencia de proveedor cartográfico
**Mitigación:** aislar el proveedor de mapas mediante abstracción de integración.

## R-012. Datos históricos excesivos
**Mitigación:** retención, archivado y estrategia específica para consultas
históricas.

## Riesgos de telemetría móvil (ADR-011)

La adopción del smartphone como fuente de telemetría introduce riesgos propios,
independientes del pipeline de ingesta (que conserva sus mitigaciones R-002/003/004).

## R-013. Teléfono sin batería
La adquisición se detiene por completo. **Mitigación:** frecuencia nominal 30 s
equilibrada (RNF-066, DA-004 resuelta), detección de silencio (RF-101) y alerta
SIN_COMUNICACION; gestión del ciclo de vida en segundo plano del SDK; carga en
vehículo.

## R-014. GPS desactivado
Posiciones nulas o inválidas sin que el conductor lo comunique. **Mitigación:**
detección de ausencia de posiciones válidas (RF-101), evento de telemetría y
alerta; verificación de permisos al asociar el dispositivo (UC-018).

## R-015. Restricción de ejecución en segundo plano
Android/iOS pueden suspender la app con pantalla apagada. **Mitigación:**
RNF-063 como requisito; **mitigación validada** en prueba de campo VT-TELE-001
(pantalla apagada, 30 s, recepción continua); el SDK gestiona el servicio en
primer plano con notificación persistente.

## R-016. Pérdida de internet
Retraso o acumulación de posiciones. **Mitigación:** buffer local del SDK y
retransmisión idempotente (RNF-064, RF-102/RN-066); el pipeline ya tolera
mensajes atrasados (RN-043).

## R-017. Precisión GPS insuficiente
Posiciones plausibles pero erróneas que distorsionan ruta/distancia. **Mitigación:**
reglas de filtrado con umbrales configurables (RN-059/060, RF-105/RN-065),
validación por saltos imposibles (RNF-025) y umbral de discrepancia (ADR-001).

## R-018. Conductor manipula/cierra la app
Telemetría interrumpida sin aviso. **Mitigación:** detección de silencio
(RF-101) con alerta; los KPI-04/08 visibilizan la cobertura; GoF de asociación
auditable (UC-018).

## R-019. Frecuencia excesiva consume batería
Agota el teléfono y provoca R-013. **Mitigación:** frecuencia nominal 30 s
validada en campo (DA-004 resuelta, RNF-066); frecuencias menores solo como
parámetro configurable futuro.

## R-020. Frecuencia insuficiente genera huecos
Reconstrucción de ruta imprecisa y huecos significativos (ya observados en
pruebas preliminares). **Mitigación:** con 30 s validados (DA-004), medición de
huecos (KPI-08), registro de gaps como eventos (RF-101) y verificación PERF-02/03.

## R-021. Teléfono no asociado al vehículo correcto
Posiciones atribuidas al vehículo equivocado. **Mitigación:** asociación
dispositivo-vehículo única y auditable (UC-018, RF-100/RF-107, RN-038/RN-062/
RN-064); validación de coherencia vehículo-viaje al iniciar.

---

## Cobertura en arquitectura y pruebas

| Riesgo | Mitigación arquitectónica | Verificación |
|---|---|---|
| R-001 | ADR-001 (fuente oficial), odómetro monotónico | test-strategy §3.2 |
| R-002/003 | Telemetría: dedupe idempotente (RN-066), reorden, tolerancia | test-strategy §3.2 |
| R-004 | ACL + ADR-005 | test-strategy §4 |
| R-005/006 | ADR-002 motor configurable, indicadores reconstruibles | test-strategy §3.1 |
| R-007/012 | ADR-003 (revisada): TimescaleDB hypertables, compresión, retención | PERF-06 |
| R-008/009/010 | backups, RBAC, monitorización | test-strategy §7, ADR-006 |
| R-013..R-021 | ADR-011 (**aprobada**, VT-TELE-001): detección de silencio (RF-101), filtrado configurable (RN-059/060, RF-105), buffer local + idempotencia (RNF-064, RF-102), frecuencia 30 s (RNF-066/DA-004), asociación auditable (UC-018, RF-107/RN-064) | CA-031..039, test-strategy §3.2/§6 |
