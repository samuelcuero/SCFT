# constraints.md — Restricciones

> Restricciones y supuestos que condicionan la arquitectura (análisis §37…§45).

---

## 1. Técnicas

| ID | Restricción | Impacto arquitectónico |
|----|-------------|------------------------|
| RES-001 | Plataforma web en V1 | SPA + API; sin apps nativas |
| RES-002 | Responsive escritorio/móvil navegador | Design system adaptable (03-ui-ux) |
| RES-003 | Integración de telemetría obligatoria (fuente MVP: smartphone — ADR-011) | Pipeline ingesta dedicado |
| RES-004 | Desacoplamiento del fabricante/tipo de dispositivo | Contrato canónico propio (ADR-005) |

## 2. Funcionales / de negocio

- **Presupuesto del MVP sin hardware telemático** (ADR-011): la adquisición de
  dispositivos GPS dedicados no forma parte del presupuesto inicial → la fuente
  de telemetría del MVP es el GPS/GNSS del smartphone del conductor
  (`MOBILE_GPS`); `DEDICATED_GPS` queda definido como evolución. El pipeline y
  el dominio no dependen del smartphone.
- **Interacción mínima del conductor:** la telemetría se adquiere y transmite
  automáticamente en segundo plano (RF-095/096, RNF-063).
- Estados únicos por vehículo y un solo viaje activo (RES-005/006) → invariantes en BD.
- Trazabilidad financiera reconstruible (RES-007) → motor de fórmulas único + imputaciones versionadas.
- Histórico crítico no destruible (RES-010, RES-011) → append-only + doble timestamp telemetría.

## 3. De alcance (fuera de V1)

Optimización IA de rutas · sensores avanzados (temperatura/puertas/combustible) · instalación de GPS dedicado · CAN Bus · telemetría mecánica avanzada · diagnóstico directo del vehículo · facturación electrónica · app móvil de gestión para conductores (la app móvil del MVP es el agente de rastreo — ADR-011 aprobada). La arquitectura los admite como extensiones (adaptadores, trama `extra`, cierre financiero auditable) sin pagar su complejidad ahora.

## 4. De equipo

Equipo pequeño → monolito modular sobre microservicios (ADR-004); herramientas gestionadas preferidas para BD/cola/backups.

## 5. De infraestructura y capacidad (abiertas)

Valores a fijar antes de cerrar diseño fino (RNF "calidad V1"): vehículos soportados, dispositivos concurrentes, usuarios concurrentes, volumen diario, RPO/RTO. **Ya resueltos:** frecuencia de tramas = **30 s nominal** (DA-004, VT-TELE-001) y tiempo máximo de actualización de posición = **p95 < 5 s** (DA-006, ADR-009). El resto se cierra con la estimación de carga + PERF-01…06.

## 6. Supuestos (SUP-001…006)

Vehículos con dispositivos compatibles e identificables (MVP: conductores con smartphone compatible con el cliente de rastreo — ADR-011); acceso a proveedor de mapas; empresa aporta fletes/gastos y define política de imputación; kilometraje disponible por al menos una fuente (MVP: cálculo por posiciones). Si un supuesto cae, la decisión asociada se reabre (ver ADRs).

## 7. Rendimiento y disponibilidad comprometidos hoy

99,5 % disponibilidad sistema e ingesta · consultas principales < 2 s (RNF-001/006/007). Todo lo demás queda como objetivo medido, no prometido, hasta las pruebas de rendimiento.
