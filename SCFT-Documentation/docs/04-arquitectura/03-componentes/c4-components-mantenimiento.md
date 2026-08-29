# c4-components-mantenimiento.md — C4 Nivel 3: Contexto de Mantenimiento Preventivo

> Módulo `mantenimiento/`. Fuente: `diagramas/mantenimiento.mmd`. Responsable del rol: RN-005 (delegación a Administrador si no existe Encargado).

---

## Componentes

| Componente | Responsabilidad | Refs |
|------------|-----------------|------|
| **GestorPlanes** | Planes por vehículo (o categoría futura): tarea, intervalo km, intervalo días, umbral de alerta %, activación | RF-061/062, RN-045/046 |
| **EvaluadorVencimientos** | Job periódico: calcula km/tiempo restante; vence al cumplirse **cualquiera** de las condiciones primero (la más restrictiva en la práctica) | RF-063, RN-047 |
| **GeneradorAlertasMant** | Alerta preventiva dentro del umbral y alerta vencida al superarse; deduplicada por `clave_dedupe` mientras la condición siga activa | RF-064/065, RN-048/049/052 |
| **RegistroMantenimientos** | Alta del servicio realizado (fecha, km, tipo, observaciones); historial append-only que nunca se sobrescribe | RF-066/067, RN-050 |
| **ActualizadorCiclo** | Tras registrar el servicio, recalcula el próximo vencimiento del plan y cierra/reemplaza alertas atendidas | RF-068 |

## Fuente de verdad del kilometraje

El evaluador consume **exclusivamente** el odómetro validado que publica Telemetría (`vehiculos.odometro_actual_km`). No lee posiciones ni hace cálculos propios — la fuente oficial se decide en ADR-001 (DA-001/002).

## Estados de una alerta de mantenimiento

```
(condición) → PENDIENTE → ATENDIDA (servicio registrado)
                       └→ DESCARTADA (con autorización + auditoría)
```

## Riesgos cubiertos

R-001 mitigado por consumo de fuente única; duplicidad de alertas evitada con índice único parcial (`schema.md` §3.5).
