# Mapeo CA↔TC — SCTF

> **Fase:** 08. Pruebas
> **Versión:** 1.1 — Actualizado 2026-08-28 (arquitectura MVP aprobada; VT-TELE-001 registrada; CA-036..039 mapeados)
> **Entradas:** `criterios-de-aceptacion.md`, `test-strategy.md`, `requerimientos/`
> **Propósito:** Mapa completo de Criterios de Aceptación (CA) a Test Cases (TC)

---

## 1. Convenciones

| Prefijo | Tipo de prueba | Herramienta |
|---|---|---|
| `TC-UNIT-xxx` | Unitaria | Jest / PyTest / xUnit |
| `TC-INT-xxx` | Integración (API ↔ BD) | Supertest / requests + PostgreSQL |
| `TC-E2E-xxx` | End-to-End (flujo completo) | Playwright / Cypress |
| `TC-PERF-xxx` | Rendimiento / Carga | k6 / JMeter |
| `TC-SEC-xxx` | Seguridad | OWASP ZAP /手動 |

---

## 2. Mapeo CA↔TC

### 2.1 Acceso (CA-001..002)

| CA | Descripción | TC | Tipo | Descripción |
|---|---|---|---|---|
| CA-001 | Inicio de sesión exitoso | TC-UNIT-001 | Unit | Validador de credenciales: email formato válido, password no vacío |
| CA-001 | | TC-INT-001 | Int | POST /auth/login con credenciales válidas → 200 + JWT |
| CA-001 | | TC-E2E-001 | E2E | Login → panel según rol (UC-001) |
| CA-002 | Rechazo de credenciales inválidas | TC-UNIT-002 | Unit | Validador rechaza email inexistente o password incorrecto |
| CA-002 | | TC-INT-002 | Int | POST /auth/login con credenciales inválidas → 401 |
| CA-002 | | TC-SEC-001 | Seg | Fuerza bruta bloqueada tras N intentos (RNF-010) |

### 2.2 Vehículos (CA-003..005)

| CA | Descripción | TC | Tipo | Descripción |
|---|---|---|---|---|
| CA-003 | Registro de vehículo | TC-UNIT-003 | Unit | Validador: placa, marca, modelo requeridos |
| CA-003 | | TC-INT-003 | Int | POST /vehiculos con datos válidos → 201 + ID |
| CA-003 | | TC-E2E-002 | E2E | Alta de vehículo y conductor (UC-002/003) |
| CA-004 | Placa duplicada | TC-UNIT-004 | Unit | Índice parcial único `ux_vehiculos_placa_activa` |
| CA-004 | | TC-INT-004 | Int | POST /vehiculos con placa existente activa → 409 |
| CA-005 | Consulta de disponibilidad | TC-INT-005 | Int | GET /vehiculos?estado=DISPONIBLE → solo disponibles |
| CA-005 | | TC-E2E-002 | E2E | (incluido en UC-002/003) |

### 2.3 Viajes (CA-006..009)

| CA | Descripción | TC | Tipo | Descripción |
|---|---|---|---|---|
| CA-006 | Programación de viaje | TC-UNIT-005 | Unit | Máquina de estados: PROGRAMADO solo desde DISPONIBLE |
| CA-006 | | TC-INT-006 | Int | POST /viajes con vehículo disponible → 201 + estado PROGRAMADO |
| CA-006 | | TC-E2E-003 | E2E | Programar viaje con asignación de recursos (UC-004) |
| CA-007 | Vehículo no disponible | TC-UNIT-006 | Unit | Validador: rechaza si estado ≠ DISPONIBLE |
| CA-007 | | TC-INT-007 | Int | POST /viajes con vehículo EN_MANTENIMIENTO → 409 |
| CA-008 | Inicio de viaje | TC-UNIT-007 | Unit | Transición atómica: EN_CURSO + EN_RUTA |
| CA-008 | | TC-INT-008 | Int | POST /viajes/{id}/inicio → viaje EN_CURSO + vehículo EN_RUTA |
| CA-008 | | TC-E2E-004 | E2E | Iniciar viaje (UC-005) |
| CA-009 | Doble asignación | TC-UNIT-008 | Unit | Índice parcial único `ux_viaje_activo_por_vehiculo` |
| CA-009 | | TC-INT-009 | Int | POST /viajes con vehículo ya activo → 409 |
| CA-009 | | TC-INT-010 | Int | Concurrencia: 2 POST simultáneos → solo 1 exitoso |

### 2.4 Gastos y rentabilidad (CA-010..014)

| CA | Descripción | TC | Tipo | Descripción |
|---|---|---|---|---|
| CA-010 | Registro de gasto | TC-UNIT-009 | Unit | Validador: categoría, valor ≥ 0, fecha |
| CA-010 | | TC-INT-011 | Int | POST /viajes/{id}/gastos → 201 + indicadores recalculados |
| CA-011 | Gasto inválido | TC-UNIT-010 | Unit | Rechaza valor negativo o no numérico |
| CA-011 | | TC-INT-012 | Int | POST /viajes/{id}/gastos con valor -100 → 422 |
| CA-012 | Distribución de gasto fijo | TC-UNIT-011 | Unit | Motor de imputación:各 método (KM, TIEMPO, N_VIAJES, PORCENTAJE) |
| CA-012 | | TC-INT-013 | Int | POST /gastos-fijos + ejecución imputación → registros creados |
| CA-013 | Cálculo del margen neto | TC-UNIT-012 | Unit | margen = ingreso − (variables + fijos imputados) |
| CA-013 | | TC-INT-014 | Int | GET /viajes/{id} → indicadores.coherentes con gastos registrados |
| CA-014 | Kilometraje inexistente | TC-UNIT-013 | Unit | datosIncompletos=true cuando km no válido |
| CA-014 | | TC-INT-015 | Int | GET /viajes/{id} con km_final ausente → indicadores.datosIncompletos=true |

### 2.5 Telemetría y monitoreo (CA-015..019)

| CA | Descripción | TC | Tipo | Descripción |
|---|---|---|---|---|
| CA-015 | Telemetría válida | TC-UNIT-014 | Unit | Validador de trama: idMensaje, tDispositivo, coords |
| CA-015 | | TC-INT-016 | Int | POST /api/v1/telemetry/positions → 202 + posición actualizada en BD |
| CA-016 | Telemetría inválida | TC-UNIT-015 | Unit | Clasificador: INVALIDO para coords imposibles |
| CA-016 | | TC-INT-017 | Int | POST /api/v1/telemetry/positions con lat=999 → resultado=INVALIDO |
| CA-017 | Mensaje duplicado | TC-UNIT-016 | Unit | Deduplicador: id_mensaje repetido → DUPLICADO |
| CA-017 | | TC-INT-018 | Int | POST mismo lote 2 veces → segundo DUPLICADO, sin efectos |
| CA-017 | | TC-PERF-017 | PERF | Reinyección de lote: idempotencia verificada |
| CA-018 | Visualización en mapa | TC-INT-019 | Int | GET /monitoreo/posiciones → última posición válida |
| CA-018 | | TC-E2E-005 | E2E | Ciclo completo: iniciar → telemetría → mapa (UC-005/006/007) |
| CA-019 | Vehículo sin comunicación | TC-UNIT-017 | Unit | Detector: tiempo > umbral → alerta |
| CA-019 | | TC-INT-020 | Int | Inactividad 30 min → alerta SIN_COMUNICACION |

### 2.6 Mantenimiento y alertas (CA-020..025)

| CA | Descripción | TC | Tipo | Descripción |
|---|---|---|---|---|
| CA-020 | Configuración de mantenimiento | TC-UNIT-018 | Unit | Validador: intervalo_km y/o intervalo_dias |
| CA-020 | | TC-INT-021 | Int | POST /mantenimientos/planes → 201 + próximo vencimiento |
| CA-021 | Mantenimiento por kilometraje | TC-UNIT-019 | Unit | Evaluador: km ≥ umbral → alerta MANT_PROXIMO |
| CA-021 | | TC-INT-022 | Int | Actualización km → alerta generada |
| CA-022 | Mantenimiento por tiempo | TC-UNIT-020 | Unit | Evaluador: fecha ≥ límite → alerta MANT_VENCIDO |
| CA-022 | | TC-INT-023 | Int | Avance de fecha → alerta generada |
| CA-023 | Dos condiciones | TC-UNIT-021 | Unit | RN-047: condición más restrictiva (cualquiera vence primero) |
| CA-024 | Registro de mantenimiento | TC-INT-024 | Int | POST /mantenimientos/realizados → historial inmutable + próximo ciclo |
| CA-024 | | TC-E2E-006 | E2E | Alerta mantenimiento generada y atendida |
| CA-025 | Gestión de alerta | TC-INT-025 | Int | PATCH /alertas/{id}/estado → ATENDIDA + auditoría |
| CA-025 | | TC-E2E-006 | E2E | (incluido en UC de mantenimiento) |

### 2.7 Reportes, dashboard, auditoría y cierre (CA-026..030)

| CA | Descripción | TC | Tipo | Descripción |
|---|---|---|---|---|
| CA-026 | Dashboard | TC-INT-026 | Int | GET /reportes/dashboard → estructura Dashboard |
| CA-026 | | TC-E2E-001 | E2E | (incluido en UC-001) |
| CA-027 | Reporte financiero | TC-INT-027 | Int | GET /reportes/flota → ingresos, costos, margen |
| CA-027 | | TC-E2E-007 | E2E | Reporte financiero con exportación (RF-073/078) |
| CA-028 | Auditoría | TC-UNIT-022 | Unit | Append-only: sin UPDATE/DELETE permitidos |
| CA-028 | | TC-INT-028 | Int | Operación auditable → registro en tabla auditoria |
| CA-028 | | TC-SEC-002 | Seg | Intento UPDATE auditoría → denegado (RNF-055) |
| CA-029 | Cierre financiero | TC-UNIT-023 | Unit | Validador: condiciones de cierre (RN-054) |
| CA-029 | | TC-INT-029 | Int | POST cierre → cierre_financiero no null + modificaciones bloqueadas |
| CA-030 | Recálculo post-modificación | TC-INT-030 | Int | Modificación autorizada → indicadores recalculados + auditoría |

### 2.8 Telemetría móvil (CA-031..039 — ADR-011 aprobada)

> **VT-TELE-001** (2026-08-28) es la prueba de campo formal que cierra DA-004
> (30 s) y DA-012 (Traccar Client SDK). Se registra como TC-FIELD-001/002.

| CA | Descripción | TC | Tipo | Descripción |
|---|---|---|---|---|
| CA-031 | Transmisión automática en segundo plano | TC-UNIT-024 | Unit | Adquisición activa con pantalla apagada (RF-095/096, RNF-063) |
| CA-031 | | **TC-FIELD-001** | **Campo** | **VT-TELE-001 (EJECUTADA 2026-08-28):** recorrido real con pantalla apagada; posiciones continuas (RF-096) |
| CA-032 | Tolerancia a pérdida de conectividad | TC-UNIT-025 | Unit | Buffer local + retransmisión sin duplicados (RNF-064, RN-042) |
| CA-032 | | TC-INT-031 | Int | Conexión interrumpida → reconexión → posiciones del buffer procesadas |
| CA-033 | Distancia por segmentos | TC-UNIT-026 | Unit | Suma de segmentos entre posiciones válidas consecutivas (RN-061) |
| CA-033 | | TC-UNIT-027 | Unit | Posición FILTRADA/INVALIDA no contribuye a distancia (RN-059/060) |
| CA-034 | Asociación dispositivo-vehículo | TC-INT-032 | Int | Tramas de un smartphone se atribuyen solo a su vehículo (RN-038/062) |
| CA-034 | | TC-INT-033 | Int | Reasignación de dispositivo cierra asociación anterior y audita (UC-018, RF-107, RN-064) |
| CA-035 | Detección de silencio del dispositivo | TC-UNIT-028 | Unit | Silencio > umbral → hueco registrado (KPI-08) + alerta (RF-101/057) |
| CA-035 | | **TC-FIELD-002** | **Campo** | **VT-TELE-001 (EJECUTADA 2026-08-28):** hueco real detectado y registrado durante prueba de campo (R-013/014/018) |
| CA-036 | Idempotencia de retransmisión | TC-UNIT-029 | Unit | `idMensaje` determinístico (`deviceId + timestamp`); reinyección → DUPLICADO sin efectos (RF-102, RN-066) |
| CA-036 | | TC-INT-034 | Int | Lote retransmitido por buffer offline → procesado una sola vez y en orden de adquisición |
| CA-037 | Autenticación de dispositivo | TC-SEC-006 | Seg | Credencial revocada → 401 inmediato + auditoría; clave nunca en logs (RF-103, RNF-068) |
| CA-037 | | TC-INT-035 | Int | `POST /api/v1/telemetry/positions` sin `X-Device-Key` → 401; con clave válida → 202 |
| CA-038 | Filtrado configurable en servidor | TC-UNIT-030 | Unit | Umbrales desde `configuracion.telemetria`; posición fuera de rango → FILTRADA (RF-105, RN-065) |
| CA-038 | | TC-INT-036 | Int | Cambio de umbral vía API → próximas tramas se clasifican con nuevos límites sin redeploy |
| CA-039 | Distancia planificada vs real | TC-UNIT-031 | Unit | Cálculo de desviación km y % entre ruta planificada y recorrida (RF-106) |
| CA-039 | | TC-INT-037 | Int | `GET /api/v1/trips/{id}/telemetry` retorna `distanciaRecorridaKm` y `desviacionKm` / `desviacionPorcentaje` |

---

## 3. Resumen de Cobertura

| CA | Total TC | Unit | Int | E2E | PERF | Seg | Campo |
|---|---|---|---|---|---|---|---|
| CA-001..002 | 6 | 2 | 2 | 1 | 0 | 1 | 0 |
| CA-003..005 | 6 | 2 | 3 | 1 | 0 | 0 | 0 |
| CA-006..009 | 9 | 4 | 4 | 1 | 0 | 0 | 0 |
| CA-010..014 | 9 | 5 | 4 | 0 | 0 | 0 | 0 |
| CA-015..019 | 8 | 4 | 3 | 1 | 1 | 0 | 0 |
| CA-020..025 | 8 | 4 | 4 | 1 | 0 | 0 | 0 |
| CA-026..030 | 8 | 2 | 4 | 1 | 0 | 1 | 0 |
| CA-031..035 (ADR-011) | 10 | 5 | 3 | 0 | 0 | 0 | 2 |
| CA-036..039 (ADR-011 extendida) | 8 | 3 | 4 | 0 | 0 | 1 | 0 |
| **Total** | **72** | **31** | **31** | **6** | **1** | **3** | **2** |

---

## 4. Criterios de Aceptación sin TC

Los siguientes CA no tienen TC asignado porque requieren **decisión pendiente**:

| CA | Razón | Pendiente de |
|---|---|---|
| — | (Ninguno en V1) | — |

---

## 5. TC Adicionales sin CA

Los siguientes TC cubren **requisitos no funcionales** sin CA equivalente:

| TC | Tipo | Requisito | Descripción |
|---|---|---|---|
| PERF-01 | PERF | RNF-001, DA-005 | Consultas CRUD con N usuarios concurrentes (p95 < 2s) |
| PERF-02 | PERF | RNF-003, DA-004/005 | Ingesta sostenida 1h sin pérdida |
| PERF-03 | PERF | RNF-024/027 | Pico 10×, recuperación < 5 min |
| PERF-04 | PERF | RNF-054 | Propagación posición → mapa < 5 s |
| PERF-05 | PERF | RNF-002 | Reportes sobre 12 meses históricos |
| PERF-06 | PERF | R-007/R-012 | Crecimiento particiones a 100M posiciones |
| PERF-07 | CAMPO | ADR-011, DA-004/012, RNF-063..067 | ✅ **VT-TELE-001** (EJECUTADA 2026-08-28): prueba de campo móvil — cierra DA-004 y DA-012 |
| SEC-003 | SEG | RNF-013 | TLS obligatorio web/API/ingesta |
| SEC-004 | SEG | RNF-012/057 | Sin secretos en repo/config |
| SEC-005 | SEG | RNF-026 | Errores sin stack trace |
| INT-MIG-01 | INT | RNF-058 | Migraciones aplican limpio sobre vacío |
| INT-MIG-02 | INT | RNF-041..043 | Restauración post-backup verificada |

---

## 6. Documentos Relacionados

| Documento | Contenido |
|---|---|
| `criterios-de-aceptacion.md` | CA-001..039 en formato Dado/Cuando/Entonces |
| `test-strategy.md` | Estrategia completa de pruebas |
| `../01-requerimientos/reglas-de-negocio.md` | RN-001..066 |
| `../01-requerimientos/requisitos-funcionales.md` | RF-001..107 |
| `../01-requerimientos/requisitos-no-funcionales.md` | RNF-001..068 |