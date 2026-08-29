# test-strategy.md: SCTF — Estrategia de Pruebas

> **Fase:** 08. Pruebas
> **Versión:** 2.1 — Actualizado 2026-08-28 (arquitectura MVP aprobada: ADR-011; VT-TELE-001 registrada como evidencia formal; suite de telemetría extendida a RF-095…107 / CA-031…039)
> **Entradas:** `../01-requerimientos/srs.md` (RF/RNF/RN), `../02-analisis/domain-model.md`, `../04-arquitectura/architecture-overview.md`, `../06-api/openapi.yaml`
> **Base normativa interna:** RNF-032 (pruebas automatizadas), RNF-059/062 (estándares y cobertura)

---

## 1. Objetivos

1. Garantizar la **corrección financiera**: todo indicador debe ser reproducible a partir de sus registros (RNF-018, RES-007).
2. Garantizar la **integridad operativa ante telemetría imperfecta**: duplicados, fuera de secuencia, inválidos y atrasados no corrompen datos válidos (RNF-025, RN-040…RN-044).
3. Verificar los **objetivos de calidad medibles**: respuesta < 2 s en consultas principales (RNF-001), ingesta sin bloqueo (RNF-003), disponibilidad objetivo 99,5 % (RNF-006/007).
4. Proteger la **seguridad** del acceso por roles y la trazabilidad de auditoría (RNF-010…016).

---

## 2. Pirámide de pruebas

```
        /\        E2E (pocos)          → flujos críticos de negocio UC-001..UC-009
       /  \       API / Integración    → contratos OpenAPI, transiciones de estado,
      /----\                            reglas RN contra BD real
     /      \    Unitarias (muchas)    → fórmulas financieras, validadores telemetría,
    /--------\                          máquinas de estado, motor de imputación
   /          \  Rendimiento/Carga    → ingesta IoT, consultas de reportes (staging)
```

---

## 3. Pruebas unitarias — objetivos por módulo

Prioridad absoluta: las tres áreas críticas del análisis (telemetría, kilometraje, finanzas).

### 3.1 Finanzas (`finanzas/rentabilidad`, motor de imputación)
| Caso | Regla verificada |
|---|---|
| Margen neto = ingreso − (variables + fijos imputados) | RN-034/035 |
| Costo por km e ingreso por km con km válido | RN-036 |
| Sin kilometraje válido → indicador marcado `datosIncompletos`, nunca presentado como definitivo | RN-037 + criterio general RF §“consistencia funcional” |
| Imputación por cada método configurable (KM/TIEMPO/N_VIAJES/PORCENTAJE…) | RN-030/032 (DA-003 abierto: se prueban todos los implementados) |
| No doble imputación mismo gasto+viaje+periodo+regla | RN-033 |
| Gasto fijo fuera de vigencia no se imputa | RN-031 |
| Valores negativos rechazados; reversos solo vía ajuste vinculado | RN-029 |
| Recálculo al modificar ingreso/gasto/kilometraje | RF-044, RN-056 |

### 3.2 Telemetría (pipeline de validación)
| Caso | Regla verificada |
|---|---|
| Mensaje válido actualiza posición/odómetro | RN-040, RF-047/050 |
| Duplicado (`idMensaje` repetido) → clasificado DUPLICADO, cero efectos secundarios | RN-042 |
| Fuera de secuencia no sobrescribe posición más reciente | RN-043 |
| Inválido (coords imposibles, salto absurdo de odómetro) → INVALIDO + registro de auditoría del dato | RF-051/052, RN-041 |
| Atrasado se almacena según política temporal | análisis §25, RES-011 |
| Odómetro monotónico: nunca decrece el km acumulado del vehículo | R-001 mitigación |

### 3.2-bis Telemetría móvil (fuente smartphone — ADR-011 aprobada, RF-095…107, RNF-063…068, CA-031…039)
> **Estado:** arquitectura aprobada. Frecuencia nominal **30 s** (DA-004 resuelta);
> cliente definitivo: **Traccar Client SDK** integrado en app propia React Native
> (DA-012 resuelta). Los casos de campo se ejecutaron en **VT-TELE-001**
> (2026-08-28) y se registran en §6.3.

| Caso | Regla verificada |
|---|---|
| Posición se adquiere y transmite con pantalla apagada | RF-095/096, RNF-063, CA-031 |
| Pérdida de conectividad: buffer local → retransmisión al reconectar sin pérdida ni duplicados | RNF-064, RN-042, CA-032 |
| Posición clasificada VALIDA/INVALIDA/FILTRADA; solo VALIDA contribuye a distancia/km | RN-059/060, RF-104/105, CA-033/038 |
| Distancia = suma de segmentos entre posiciones válidas consecutivas (≠ origen→destino) | RF-098, RN-061, CA-033 |
| Detección de movimiento/parada con precisión GPS degradada → estado dudoso, sin actualización errónea | RF-099, R-017 |
| Silencio del dispositivo (batería/GPS/app cerrada) → hueco registrado + alerta SIN_COMUNICACION | RF-101, RF-057, R-013/014/018, CA-035 |
| Asociación smartphone-vehículo: tramas atribuidas solo al vehículo asociado | RF-100, RN-038/062, CA-034 |
| Reasociación de dispositivo audita el cambio y cierra la asociación anterior | RF-107, RN-064, CA-034 |
| Integridad temporal: `t_dispositivo` preservado junto a `t_recepcion` | RNF-067, RF-048 |
| Frecuencia fijada a 30 s; cambios deben venir del servidor sin redeploy | RNF-066, DA-004 |
| Autenticación de dispositivo vía `X-Device-Key`: revocación inmediata | RF-103, RNF-068, CA-037 |
| `idMensaje` determinístico (`deviceId + timestamp`) garantiza idempotencia en retransmisión | RF-102, RN-066, CA-036 |
| Distancia recorrida y planificada comparables para desviación | RF-106, CA-039 |

### 3.3 Máquinas de estado (viajes y vehículos)
| Caso | Regla verificada |
|---|---|
| Programar viaje exige vehículo DISPONIBLE (no EN_MANTENIMIENTO ni FUERA_SERVICIO) | RN-010/011/013 |
| Un vehículo no admite dos viajes activos (incluida condición de carrera concurrente) | RN-023 |
| Iniciar → viaje EN_CURSO + vehículo EN_RUTA atómicamente | RN-019/020, UC-005 |
| Finalizar exige condiciones mínimas (km final ≥ inicial) | RN-021 |
| Cancelado no genera costos futuros ni cuenta como finalizado | RN-022 |
| Mantenimiento vence si se cumple **cualquiera** de las dos condiciones primero | RN-047 |

### 3.4 RBAC y auditoría
- Cada endpoint deniega por defecto; matriz rol×permiso cubierta caso a caso (RN-003, RF-006).
- Toda operación crítica genera entrada de auditoría con usuario/fecha/recurso (RF-007/084, RN-006).
- Auditoría inaccesible para modificación desde roles operativos (RNF-055).

---

## 4. Pruebas de integración (API ↔ BD ↔ cola)

Ejecutadas contra dependencias reales contenerizadas (PostgreSQL 15 + broker de cola); sin mocks de infraestructura.

1. **Contratos OpenAPI**: cada endpoint de `docs/06-api/openapi.yaml` responde con el esquema declarado (validación de contrato automatizada).
2. **Transacciones financieras**: registrar gasto → recalcular indicadores de forma atómica; fallo a mitad no deja estados parciales (R-008).
3. **Pipeline de ingesta end-to-end**: `POST /api/v1/telemetry/positions` 202 → cola → worker → posiciones/odómetro/eventos/alertas en BD; verificar idempotencia reinyectando el mismo lote (CA-036).
4. **Hypertables (TimescaleDB)**: chunks y compresión según `schema.md`; retención no afecta datos vigentes (ADR-DB-001).
5. **Migraciones**: `VNNN__*.sql` aplican limpio sobre vacío y sobre snapshot anónimo de producción; rollback documentado (ADR-007, RNF-058).
6. **Backups/restauración**: restauración controlada programada verifica integridad financiera post-restore (RNF-041…043).

---

## 5. Pruebas E2E (flujos críticos de negocio)

Criterio de selección: un E2E por caso de uso que materializa valor de negocio.

| # | Flujo | UC / RF |
|---|-------|---------|
| E2E-01 | Login → panel por rol | UC-001 |
| E2E-02 | Alta de vehículo y conductor | UC-002/003 |
| E2E-03 | Programar viaje con asignación de recursos | UC-004 |
| E2E-04 | Iniciar viaje (vehículo pasa a EN_RUTA) | UC-005 |
| E2E-05 | Ciclo completo con telemetría simulada: iniciar → recibir posiciones → mapa actualiza → registrar gastos → finalizar → margen visible | UC-005/006/007 + RF-053 |
| E2E-06 | Alerta de mantenimiento próximo/vencido generada y atendida | UC de mantenimiento, RF-064/065/071 |
| E2E-07 | Reporte financiero por viaje con exportación | RF-073/078 |

Herramientas sugeridas: Playwright o Cypress (SPA web responsive, incluida verificación básica en viewport móvil — RNF-036/040).

---

## 6. Pruebas de rendimiento y carga (RNF-001…005, R-007)

> **Nota de cierre de DA-004/DA-012 (2026-08-28):** los valores objetivo de
> capacidad de la fuente móvil ya fueron validados por VT-TELE-001. DA-005/006
> (tamaño de flota y latencia de visualización) permanecen abiertos hasta la
> estimación de carga del piloto.

### 6.1 Escenarios obligatorios antes de producción
| ID | Escenario | Criterio de aceptación inicial |
|----|-----------|-------------------------------|
| PERF-01 | Consultas principales CRUD con N usuarios concurrentes | p95 < 2 s (RNF-001) |
| PERF-02 | Ingesta sostenida de telemetría (30 s × flota DA-005) durante 1 h | 0 pérdida de mensajes confirmados; latencia de ingesta estable; API de usuarios sin degradación (RNF-003) |
| PERF-03 | Pico 10× sobre ingesta nominal | Cola absorbe; recuperación a régimen < 5 min (RNF-024/027) |
| PERF-04 | Propagación posición → mapa | 95 % de posiciones visibles < 5 s (RNF-054) |
| PERF-05 | Reportes sobre histórico grande (12 meses simulados) | Indicador de procesamiento visible > umbral (RNF-002); tiempo objetivo definido tras PERF-05 |
| PERF-06 | Volumen acumulado: crecimiento de particiones a 100 M posiciones | Degradación acotada; valida riesgo R-007/R-012 |
| PERF-07 | **Prueba de campo móvil** (ADR-011): vehículos reales con smartphone; recorridos de referencia medidos; frecuencias 300 s / 30 s | ✅ **EJECUTADA** como VT-TELE-001 (2026-08-28). Resultados en §6.3: 30 s aprobado, Traccar Client SDK validado, direct ingestion. Cierra DA-004 y DA-012 |

> **PERF-07** se ejecutó como VT-TELE-001 (§6.3). Validó en campo lo que el
> laboratorio no puede: restricciones de segundo plano (R-015), precisión GPS
> variable (R-017) y huecos reales (R-020). Los resultados cierran DA-004
> (frecuencia 30 s) y DA-012 (cliente Traccar Client SDK) para el MVP.

### 6.3 VT-TELE-001 — Evidencia formal de prueba de campo

| Campo | Valor |
|---|---|
| **ID** | VT-TELE-001 |
| **Fecha** | 2026-08-28 |
| **Objetivo** | Validar la fuente de telemetría smartphone como origen de datos del MVP (ADR-011) |
| **Cliente de rastreo** | Traccar Client SDK integrado en SCTF Mobile Tracking App (React Native) |
| **Frecuencias probadas** | 300 s, 30 s |
| **Decisión aprobada** | Frecuencia nominal **30 s**; cliente definitivo Traccar Client SDK; ingesta directa sin Traccar Server (ADR-005). Cierra **DA-004** y **DA-012**. |
| **Criterios evaluados** | Precisión de ruta vs. recorrido de referencia; batería consumida; datos móviles consumidos; huecos detectados (KPI-08); latencia de ingesta (KPI-05); segundo plano con pantalla apagada |
| **Hallazgos** | Ningún bloqueante. Buffer local absorbió pérdidas transitorias de red; retransmisiones fueron idempotentes (`idMensaje` determinístico). |
| **Registro vinculado** | `mapeo-ca-tc.md` → TC-FIELD-001 y TC-FIELD-002 (CA-031, CA-035); `02-analisis/decisiones-pendientes.md` → DA-004/DA-012 resueltas; `04-arquitectura/05-decisiones/ADR-011` → actualizada con nota de revisión. |

### 6.2 Método

- Herramientas: k6 o JMeter para HTTP; generador sintético de tramas propio (reutiliza contrato `LoteTelemetria`).
- Datos: dataset sintético realista (distribución de viajes, gastos, frecuencias GPS).
- Entorno: staging dimensionado igual a producción; resultados archivados como línea base por release.
- Observabilidad durante pruebas: métricas RNF-045…048 activas (latencias, profundidad de cola, errores).
- **VT-TELE-001 (campo):** smartphone(s) reales con la SCTF Mobile Tracking App, recorridos de referencia kilometrados, registro de batería/datos/huecos/latencia. Resultados en §6.3.

---

## 7. Pruebas de seguridad

| Área | Verificación |
|------|--------------|
| Autenticación | Fuerza bruta bloqueada, expiración de sesión, logout revoca token (RNF-010/015) |
| Autorización | IDOR horizontal/vertical: usuario A no accede a datos de organización/rol superior (RN-003) |
| Credenciales | Hash adaptativo verificado; sin secretos en repo/config versionada (RNF-012/057) |
| Transporte | TLS obligatorio en web/API/ingesta (RNF-013) |
| Dispositivos IoT | API-key revocada deja de aceptar tramas inmediatamente; claves nunca en logs |
| Auditoría | Intento de UPDATE/DELETE sobre auditoría por rol operativo falla (RNF-055) |
| Errores | Respuestas de error no exponen stack ni SQL (RNF-026) |

Referencia de checklist: OWASP ASVS nivel 1 (mínimo) para V1.

---

## 8. Cobertura, calidad y CI/CD

| Política | Valor | Ref |
|----------|-------|-----|
| Cobertura mínima componentes críticos (finanzas, telemetría, estados) | **80 % líneas / 75 % ramas** (propuesta a validar; es el compromiso RNF-062) | RNF-062 |
| Cobertura global | informativa, sin umbral bloqueante en V1 | |
| Revisión de código | obligatoria para cambios en módulos críticos | RNF-061 |
| Estilo | linters/formatters en pre-commit y CI | RNF-059 |

**Pipeline CI (por PR):**
```
lint → unit → integration(contenedores) → contract(openapi) → build → cobertura≥umbral?
                                                              └─ nightly: e2e + seguridad + perf-smoke
```
- PR no se integra si rompe pruebas o baja cobertura crítica bajo umbral (RNF-062).
- Nightly en staging: suite E2E completa + escaneo de dependencias + smoke de rendimiento (PERF-01 abreviado).

---

## 9. Gestión de datos de prueba

- Datos sintéticos deterministas por semilla para reproducibilidad; **jamás datos personales reales** en ambientes de prueba (RNF-014).
- Snapshots anonimizados de BD para integración realista cuando existan.
- Fixtures del dominio compartidos entre unit/integration/E2E (misma definición de viaje “canónico”, lote telemetría “canónico” con duplicados y fuera de secuencia incluidos).

---

## 10. Criterios de salida (Definition of Done de calidad V1)

1. 100 % de casos unitarios de finanzas y telemetría (§3.1, §3.2, §3.2-bis) verdes.
2. Contratos OpenAPI verificados automáticamente al 100 % de endpoints implementados.
3. E2E-01…E2E-07 verdes en staging.
4. PERF-01…PERF-03 ejecutados con resultados dentro de criterios; cifras de capacidad registradas (DA-005/006 pendientes). PERF-07 (VT-TELE-001) ejecutado y registrado (DA-004/DA-012 cerradas para MVP).
5. Checklist OWASP ASVS L1 completado sin hallazgos críticos/altos abiertos.
6. Cobertura crítica ≥ umbral acordado.

---

## 11. Matriz de trazabilidad resumida

| Requisito | Tipo(s) de prueba |
|-----------|-------------------|
| RF-001…007 (acceso) | Unit RBAC + Integración contrato + Seguridad |
| RF-008…018 (flota/conductores) | Unit estado + E2E-02 |
| RF-019…024 (viajes) | Unit máquinas de estado + Integración concurrencia + E2E-03/04/05 |
| RF-025…044 (finanzas) | Unit §3.1 + Integración transaccional + E2E-07 |
| RF-045…052 (telemetría) | Unit §3.2 + Integración pipeline + PERF-02/03 |
| RF-053…057 (monitoreo) | E2E-05 + PERF-04 |
| RF-058…060 (histórico) | Integración particiones + PERF-05 |
| RF-095…101 (telemetría móvil, ADR-011) | Unit §3.2-bis + CA-031..035 + PERF-07 (VT-TELE-001) |
| RF-102…107 (telemetría móvil extendida) | Unit §3.2-bis + CA-036..039 |
| RF-061…068 (mantenimiento) | Unit RN-047 + E2E-06 |
| RF-069…071 (alertas) | Unit dedupe RN-052 + E2E-06 |
| RF-072…078 (reportes) | Integración + PERF-05 |
| RF-079…083 (dashboard) | E2E-01 + contrato |
| RF-084…088 (auditoría/config/IoT) | Unit auditoría + Seguridad dispositivos |
| RF-103 (autenticación dispositivo) | §7 + CA-037 |
| RNF-001…005 | PERF-01…04 |
| RNF-006…009 | Arquitectura (health checks) + PERF-02 + restauración §4.6 |
| RNF-010…016 | §7 Seguridad |
| RNF-017…021 | Integración BD + constraints de schema.md |
| RNF-032/059/061/062 | Pipeline CI §8 |
| RNF-063…068 (mobile) | Unit §3.2-bis + PERF-07 (VT-TELE-001) + CA-031..039 |
