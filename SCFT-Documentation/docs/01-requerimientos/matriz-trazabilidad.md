# Matriz de Trazabilidad

## Cadena canónica de trazabilidad

```
RN → RF → UC → US → CA → TC (caso de prueba, ver 08-pruebas)
```

Los artefactos de capas posteriores (análisis, arquitectura, datos, API, pruebas)
referencian los IDs de esta carpeta. Esta matriz es el punto de partida; la versión
completa capa-a-capa se mantiene en `02-analisis` y `08-pruebas`.

## Reglas y funcionalidades → caso de uso → historia → criterio

| Regla / Funcionalidad | Caso de uso | Historia | Criterio |
|---|---|---|---|
| RN-003 | UC-001 | US-001 | CA-001, CA-002 |
| RN-007 | UC-002 | US-004 | CA-003, CA-004 |
| RN-010 | UC-004 | US-007 | CA-007 |
| RN-023 | UC-005 | US-011 | CA-008, CA-009 |
| RN-035 | UC-009 | US-019 | CA-013 |
| RN-037 | UC-009 | US-020 | CA-014 |
| RN-040 | UC-010 | US-021 | CA-015, CA-016 |
| RN-042 | UC-010 | US-021 | CA-017 |
| RN-044 | UC-011 | US-022 | CA-018 |
| RN-047 | UC-012 | US-027 | CA-023 |
| RN-050 | UC-012 | US-029 | CA-024 |
| RN-051 | UC-013 | US-030 | CA-025 |
| RN-055 | UC-006 | US-012 | CA-029 |
| RN-056 | UC-009 | US-019 | CA-030 |
| RN-057 | UC-010 | US-021 | CA-015, CA-016 |
| RN-058 | UC-010 | US-021 | CA-017 |
| RN-059 | UC-010, UC-019 | US-039 | CA-033 |
| RN-060 | UC-020 | US-038 | CA-033 |
| RN-061 | UC-020 | US-038 | CA-033 |
| RN-062 | UC-018 | US-036 | CA-034 |
| RN-064 | UC-018 | US-036 | CA-034 |
| RN-065 | UC-010 | US-021 | CA-038 |
| RN-066 | UC-010, UC-017 | US-040 | CA-036 |

## Cobertura por módulo (RF)

| Módulo | RF | UC | US | CA |
|---|---|---|---|---|
| Gestión de usuarios y acceso | 001–007 | UC-001, UC-016 | US-001..003 | CA-001..002, CA-028 |
| Vehículos y flota | 008–015 | UC-002 | US-004..007 | CA-003..005 |
| Conductores | 016–018 | UC-003 | US-008..009 | — |
| Viajes | 019–024 | UC-004..006 | US-010..013 | CA-006..009 |
| Ingresos y gastos variables | 025–033 | UC-007 | US-014..015 | CA-010..011 |
| Gastos fijos e imputación | 034–038 | UC-008 | US-016..017 | CA-012 |
| Rentabilidad | 039–044 | UC-009 | US-018..020 | CA-013..014, CA-030 |
| Telemetría e IoT | 045–052 | UC-010 | US-021 | CA-015..017 |
| Monitoreo e histórico | 053–060 | UC-011 | US-022..025 | CA-018..019 |
| Mantenimiento | 061–068 | UC-012 | US-026..029 | CA-020..024 |
| Alertas | 069–071 | UC-013 | US-030..031 | CA-025 |
| Reportes y exportación | 072–078 | UC-014 | US-032..035 | CA-027 |
| Dashboard | 079–083 | UC-015 | US-032 | CA-026 |
| Auditoría | 084–085 | UC-016 | US-003 | CA-028 |
| Configuración | 086–088 | — | — | — |
| Cierre y reapertura financiera | 089–091 | UC-006 | US-012 | CA-029, CA-030 |
| Kilometraje y conciliación | 092–094 | UC-010 | US-021 | CA-015..017 |
| Telemetría móvil (ADR-011, aprobada) | 095–107 | UC-010, UC-017..022 | US-036..041 | CA-031..039 |

## Notas

- `RF-018` se valida indirectamente vía UC-003 y criterios de asignación de viaje.
- `RF-026` (actualización de flete) y `RF-033` (modificación/eliminación de gasto) quedan sujetos a `DA-008/009` (cierre financiero y correcciones post-cierre).
- Configuración (`RF-086..088`) requiere historias y criterios explícitos pendientes de validación; se cubre en pruebas de integración y seguridad.
- `TC-xxx` (casos de prueba) se asignará en `08-pruebas/criteria-de-aceptacion-mapeo.md`.
- `RN-057/058` y `RF-092..094` (kilometraje y conciliación) implementan `DA-001/002` resueltos.
- `RN-054..056` y `RF-089..091` (cierre y reapertura financiera) implementan `DA-008/009` resueltos.
- `RF-095..107`, `RN-059..066`, `UC-017..022`, `US-036..041` y `CA-031..039` (telemetría móvil) implementan `ADR-011` (**aprobada** tras la prueba de campo VT-TELE-001); frecuencia nominal **30 s** (DA-004 resuelta) y cliente móvil **React Native + Traccar Client SDK** (DA-012 resuelta).
- El segundo `RN-006` original, antes renumerado como `RN-057` (D-T05), se renumeró a `RN-063` por colisión con la regla de fuente oficial de kilometraje (ver D-T08 en `glossary.md`).