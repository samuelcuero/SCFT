# c4-components-operacion.md — C4 Nivel 3: Contexto de Operación Logística

> Módulos `flota/` y `viajes/` del monolito. Fuente: `diagramas/operacion.mmd`.

---

## Componentes

| Componente | Responsabilidad | Reglas/Refs | Dependencias |
|------------|-----------------|-------------|--------------|
| **ServicioVehiculos** | ABM de vehículos (placa, marca, modelo, tipo, año, odómetro inicial); consulta de flota | RF-008…011, RN-006/007 | Repositorio Vehiculos |
| **MaquinaEstadosVehiculo** | Único estado vigente; transiciones válidas con motivo; bloqueo pesimista para evitar carreras | RF-012/013, RN-008…013 | Auditoría |
| **ServicioConductores** | Registro, consulta, habilitación; asociación temporal conductor-vehículo-viaje trazable | RF-015…018, RN-014…016 | Repositorio Conductores |
| **ValidadorDisponibilidad** | Verifica vehículo DISPONIBLE sin viaje activo y conductor habilitado libre antes de asignar | RN-010…013, RES-006 | MaquinaEstados, Servicios |
| **ServicioViajes** | Ciclo de vida completo: crear → iniciar (atómico con cambio a EN_RUTA) → finalizar (km final ≥ inicial) → cancelar; filtros de consulta | RF-019…024, RN-017…023 | ValidadorDisponibilidad, finanzas (eventos de cierre) |

## Puntos de integración

- **→ Finanzas:** al finalizar/cancelar un viaje se emite evento interno para consolidación financiera (UC-006).
- **← Telemetría:** el odómetro actual del vehículo es actualizado **solo** por workers validados (RF-050); la operación nunca edita km manualmente salvo corrección autorizada auditada.
- **Auditoría:** toda transición registra usuario/fecha/motivo (RF-084).

## Riesgos cubiertos aquí

R-010 parcialmente (estados consistentes), RES-005/RES-006 (invariantes en BD + aplicación: índices únicos parciales en schema.md §3.2).
