# quality-attributes.md — Atributos de calidad (escenarios)

> Cada atributo: escenario → requisito fuente → táctica arquitectónica → verificación.

---

## 1. Rendimiento

| Escenario | Fuente | Tácticas | Verificación |
|-----------|--------|----------|--------------|
| Consulta principal con carga normal responde < 2 s | RNF-001 | Cache de última posición, índices por patrón de consulta, paginación obligatoria | PERF-01 |
| Reportes complejos > umbral muestran indicador de proceso | RNF-002 | Procesamiento asíncrono + estados de generación | PERF-05 |
| Nueva posición reflejada en mapa dentro del objetivo | RNF-004 | Ingest desacoplada, cache caliente; mecanismo push a decidir (DA-006) | PERF-04 |

## 2. Disponibilidad

| Escenario | Fuente | Tácticas |
|-----------|--------|----------|
| 99,5 % sistema y recepción IoT | RNF-006/007 | Statelessness + réplicas, health-gate con rollback |
| Recuperación tras caída en tiempo objetivo | RNF-008 | Orquestador reinicia; backups/PITR |
| Cero pérdida de telemetría confirmada | RNF-009 | ACK solo tras enqueue; cola persistente |

## 3. Seguridad

Escenarios y tácticas detallados en `04-vistas-especializadas/security-architecture.md` (RBAC server-side, hash adaptativo, TLS, superficie IoT separada). Verificación: test-strategy §7.

## 4. Integridad y consistencia

| Escenario | Fuente | Táctica |
|-----------|--------|---------|
| Mensaje duplicado/atrasado no corrompe datos | RN-040…044, RNF-025 | Idempotencia por idMensaje + monotonicidad odómetro |
| Indicador financiero reconstruible | RNF-018 | Materialización como caché regenerable |
| Duplicados de negocio bloqueados | RNF-021, RN-007/023/033 | Constraints únicas parciales en BD |

## 5. Escalabilidad

| Escenario | Fuente | Táctica |
|-----------|--------|---------|
| Flota y dispositivos crecen sin rediseño | RNF-022/024 | API/Ingest stateless horizontales; cola amortigua |
| Histórico GPS crece años | RNF-023, R-007/R-012 | Particiones mensuales + archivado (ADR-003) |

## 6. Fiabilidad ante datos imperfectos

Dispositivos pierden señal, duplican, llegan tarde (restricciones operativas). El pipeline clasifica cada mensaje (VALIDO/DUPLICADO/FUERA_SECUENCIA/ATRASADO/INVALIDO) y jamás deja que un dato inválido toque el estado operativo válido.

## 7. Mantenibilidad y testabilidad

| Escenario | Fuente | Táctica |
|-----------|--------|---------|
| Cambio localizado por contexto | RNF-028/029 | Módulos con fronteras forzadas + dependency rule |
| Regresión financiera detectada antes de prod | RNF-032/062 | Cobertura crítica ≥ umbral en CI; fórmulas centralizadas |
| Decisión trazable | RNF-031 | ADRs en `05-decisiones/` |

## 8. Usabilidad / accesibilidad / compatibilidad

Interfaz consistente, navegación clara, mensajes accionables, responsive V1, contraste y no-dependencia exclusiva del color (RNF-033…040). Detalle funcional en `docs/03-ui-ux/`.

## 9. Interoperabilidad y configurabilidad

Adaptadores por integración, APIs documentadas (`openapi.yaml`), independencia de fabricante/mapa (RNF-049…051); parámetros operativos configurables sin código (RNF-052), config por entorno (RNF-053).

## 10. Auditabilidad y observabilidad

Bitácora append-only consultable (RF-084/085, RNF-054/055); logs estructurados con correlationId, métricas y alertas operativas (RNF-045…048).
