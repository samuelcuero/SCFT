# Glosario SCTF — Fuente Única de Verdad (SSOT) de Términos

> **Versión:** 1.0
> **Estado:** Congelado para la reestructuración documental (ver CHANGELOG)
> **Alcance:** Este glosario es la referencia obligatoria para cualquier documento de `docs/`. Si un término aparece aquí, su forma canónica **no puede variar** entre capas (producto → requerimientos → análisis → UX → arquitectura → datos → API → pruebas).
>
> **Cómo proponer cambios:** modificar un término canónico requiere (1) actualizar este archivo en un commit propio y (2) una tarea explícita de actualización en cadena de los documentos que lo usan. Ver `CHANGELOG.md`.

---

## 1. Reglas de escritura canónica

| Regla | Convención | Ejemplo |
|---|---|---|
| Estados de dominio | MAYÚSCULAS_CON_GUION_BAJO | `EN_RUTA`, `EN_CURSO` |
| Identificadores de artefactos | Prefijo + número de 3 dígitos, sin ceros internos omitidos | `RF-001`, `ADR-010` |
| Entidades de negocio | Singular en texto, plural en tablas (`snake_case`) | el viaje → tabla `viajes` |
| Código / API | `camelCase` en JSON | `odometroActualKm` |
| Base de datos | `snake_case`, tablas en plural | `mensajes_telemetria` |

---

## 2. Roles del sistema

> ⚠️ **Decisión de terminología D-T01:** Los nombres canónicos de rol son los del **RN-004** (requerimientos). La especificación UX v1.2 introdujo identificadores RBAC técnicos (`ADMINISTRADOR_SISTEMA`, etc.) que **no** reemplazan a los perfiles funcionales; se mapean así:

| Rol funcional canónico (RN-004/RN-005) | Identificador RBAC (UX) | Obligatorio | Notas |
|---|---|---|---|
| Administrador (admin) | `ADMIN_FLOTA` (en UX: `ADMINISTRADOR_SISTEMA`) | Sí | Rol raíz. Gestiona flota, usuarios, configuración, cierres y reaperturas financieras. Absorbe funciones de mantenimiento cuando no existe mecánico (RN-005). |
| Operador (operador) | `OPERADOR_DESPACHO` | Sí | Único rol operativo. Crea/inicia viajes, **y además Ver+Modificar Mantenimiento y Finanzas** (incluye registro de gastos, imputaciones operativas, planes de mantenimiento y reapertura de cierres autorizada). |
| Encargado de Mantenimiento (mecanico) | `MECANICO_TALLER` | No (opcional) | Si no existe, sus funciones las asume el Administrador de Flota (RN-005). |

**Prohibido:** usar "Despachador", "Admin de sistema" u otras variantes como nombre de rol.

---

## 3. Estado operativo del vehículo

> Fuente: RF-012, RN-008/009 · Esquema: `vehiculos.estado` CHECK · API: `EstadoVehiculo`

| Valor canónico | Significado | Restricciones clave |
|---|---|---|
| `DISPONIBLE` | Puede ser asignado a un nuevo viaje | Único estado asignable (RN-013) |
| `EN_RUTA` | Tiene un viaje activo en curso | No admite segundo viaje activo (RN-012/RN-023) |
| `EN_MANTENIMIENTO` | En proceso de mantenimiento | No asignable (RN-010) |
| `FUERA_SERVICIO` | Inhabilitado operativamente | No asignable (RN-011) |

Reglas transversales: estado único vigente (RN-008); todo cambio se audita con fecha/hora/usuario/motivo (RF-013).

---

## 4. Estado del viaje

> Fuente: RF-021, RN-019..023 · Esquema: `viajes.estado` CHECK · API: `EstadoViaje`

| Valor canónico | Significado | Transición asociada |
|---|---|---|
| `PROGRAMADO` | Creado, recursos asignados, sin iniciar | Creación (UC-004) |
| `EN_CURSO` | En operación; vehículo pasa a `EN_RUTA` | Inicio (UC-005, RN-020) |
| `FINALIZADO` | Operación cerrada; habilita consolidación financiera | Finalización (UC-006, RN-021) |
| `CANCELADO` | Anulado; no genera costos futuros ni cuenta como finalizado | Cancelación (RN-022) |

**❌ Término prohibido:** `DESPACHADO` — apareció en UX v1.2 (UF-001) y **no existe** en requerimientos, esquema ni API. Se normaliza a `PROGRAMADO`. Ver D-T02.

Concepto distinto: **Cierre financiero** — atributo posterior (`viajes.cierre_financiero`, DA-008/RN-054), no es un estado del viaje.

---

## 5. Clasificación de mensajes de telemetría

> Fuente: análisis §25 · Esquema: `mensajes_telemetria.resultado` CHECK · ADR-003

| Valor canónico | Efecto en el sistema |
|---|---|
| `VALIDO` | Actualiza posición/kilómetro/eventos (RN-040) |
| `DUPLICADO` | Sin efectos secundarios; dedupe por `idMensaje` global único (RN-042) |
| `INVALIDO` | Nunca actualiza operación; se conserva con motivo (RF-052, RN-041) |
| `FUERA_SECUENCIA` | No sobrescribe información más reciente (RN-043) |
| `ATRASADO` | Se almacena según política temporal (RES-011, ventana pendiente DA-004/DA-006) |

⚠️ **Decisión de terminología D-T03 (pendiente de aplicar en Fase 5):** `telemetria-architecture.md` §8.2 define la clave de deduplicación como `f(device_id, timestamp, hash)` con ventana temporal; el contrato canónico es **`id_mensaje` único global** (openapi.yaml + schema.md). Prevalece `id_mensaje`.

---

## 6. Tipos y estados de alerta

> Fuente: RF-069..071, RN-051..053 · Esquema: `alertas.tipo` / `alertas.estado`

Tipos canónicos (los únicos definidos para V1):

| Tipo | Origen |
|---|---|
| `MANT_PROXIMO` | Umbral preventivo alcanzado (RN-048) |
| `MANT_VENCIDO` | Condición de mantenimiento superada (RN-049) |
| `SIN_COMUNICACION` | Dispositivo supera intervalo sin transmitir (RF-057) |
| `TELEMETRIA_INVALIDA` | Tramas inválidas/inconsistentes recurrentes (RF-070) |

Estados canónicos: `PENDIENTE` → `ATENDIDA` | `DESCARTADA` (con dedupe por `clave_dedupe`, RN-052).

**Fuera de alcance V1 (no definir como tipos aún):** exceso de velocidad, pánico/SOS, geocercas. Aparecen en UX H-02 y telemetria-view §9.2 como evolución futura; ver D-T04.

---

## 7. Kilometraje

| Término | Definición canónica |
|---|---|
| Odómetro inicial | Valor declarado al registrar el vehículo (`vehiculos.odometro_inicial_km`) |
| Odómetro reportado | Kilometraje que el dispositivo incluye opcionalmente en la trama (RF-049). **Con la fuente móvil del MVP no está disponible** (ADR-011) |
| Kilometraje calculado | Estimado por posiciones GPS (Haversine entre posiciones válidas consecutivas — RN-061). Rol: respaldo según ADR-001; **fuente *de facto* primaria durante el MVP** (ADR-011) |
| Kilometraje Operativo Oficial | `vehiculos.odometro_actual_km`: monotónico, escrito SOLO por el worker de telemetría o corrección auditada (ADR-001) |
| Conciliación | Proceso de comparación entre fuentes cuando \|físico − sistema\| > umbral (DA-002, abierto) |

Jerarquía propuesta (ADR-001, 🔶 pendiente): ancla = odómetro físico → entre anclas = reportado válido validado contra saltos → respaldo = calculado.

---

## 7-bis. Telemetría móvil (ADR-011)

> Fuente: ADR-011, RF-045..052, RF-095..107, RN-059..062, RNF-063..068

| Término | Definición canónica |
|---|---|
| Fuente de telemetría | Origen de las posiciones. Para el MVP: **GPS/GNSS del smartphone del conductor** (restricción de presupuesto, sin hardware GPS dedicado) |
| DispositivoTelemetria (TelemetrySource / TrackingDevice) | Abstracción de dominio que representa cualquier origen de telemetría, con `tipo_fuente`: `MOBILE_GPS` (MVP) o `DEDICATED_GPS` (futuro). El smartphone es una instancia, no un atributo de Vehículo |
| `MOBILE_GPS` | Fuente móvil: smartphone del conductor con cliente de rastreo que transmite automáticamente en segundo plano |
| `DEDICATED_GPS` | Dispositivo GPS físico dedicado instalado en el vehículo; fuera del MVP, soportado como evolución |
| Traccar Client | App de rastreo usada **solo durante la fase de validación técnica**, configurada contra el contrato de ingesta propio (ADR-005). **El SCTF no depende de Traccar** |
| Traccar Client SDK | SDK integrado en la app propietaria SCTF Mobile Tracking App para producción (DA-012 resuelta, 2026-08-28) |
| Cliente de rastreo móvil | App SCTF Mobile Tracking App en el smartphone que adquiere posiciones por GPS/GNSS y las transmite directamente al endpoint propio |
| Timestamp de adquisición | `t_dispositivo`: fecha/hora en que el GPS obtuvo la posición (se preserva siempre — RNF-067) |
| Timestamp de recepción | `t_recepcion`: fecha/hora en que el servidor recibió la posición; base de KPI-05 (latencia) |
| Posición válida | Posición clasificada `VALIDA` tras validación (RN-059); única que actualiza operación |
| Posición filtrada | Posición clasificada `FILTRADA`; no se usa para distancia ni kilometraje (RN-060) |
| Hueco de telemetría (gap) | Intervalo ≥ 2× la frecuencia configurada sin posiciones válidas durante operación; se registra como evento (RF-101) y alimenta KPI-08 |
| Detección de silencio | Capacidad del sistema de detectar que un dispositivo dejó de reportar (RF-101, extiende RF-057) |
| Estado de comunicación del dispositivo | Estado **derivado** calculado a partir de `last_seen_at` (§7-ter): `ONLINE`, `SILENCIO_RECIENTE`, `OFFLINE`. Diferente del estado operativo del vehículo |
| Prueba de campo | Prueba con smartphone real y recorridos de referencia (VT-TELE-001) para cerrar DA-004 (30 s) y DA-012 (cliente móvil) |

> **Nota de certeza:** la frecuencia de transmisión del MVP es **30 s**
> (DA-004 resuelta) y el cliente de producción es la **SCTF Mobile Tracking App**
> con Traccar Client SDK (DA-012 resuelta).

---

## 7-ter. Estados de comunicación del dispositivo

> Fuente: `03-ui-ux/estados-vehiculo-viaje.md` §4-bis · RF-057, RF-101, RNF-063

Estado **derivado** (no columnable en `dispositivos`) calculado a partir de
`dispositivos.last_seen_at` y la frecuencia configurada (`telemetria.intervalo_s`):

| Valor canónico | Significado |
|---|---|
| `ONLINE` | Última comunicación ≤ 2× la frecuencia nominal (para 30 s: ≤ 60 s) |
| `SILENCIO_RECIENTE` | Última comunicación entre 2× y 5× la frecuencia nominal; informativo, sin alerta |
| `OFFLINE` | Última comunicación > 5× la frecuencia nominal; genera alerta `SIN_COMUNICACION` (RF-101) |

**Separación semántica:** este estado describe **comunicación del dispositivo**;
`vehiculos.estado` (§3) describe **disponibilidad operativa**. Un vehículo puede
estar `DISPONIBLE` mientras su dispositivo está `OFFLINE`.

| Término | Definición canónica | Fuente |
|---|---|---|
| Flete bruto | Ingreso total del viaje (`flete_bruto`) | RF-025, RN-024 |
| Gasto variable | Combustible, peajes, viáticos, parqueaderos (según configuración) | RN-026 |
| Gasto fijo | Seguros, impuestos, depreciación (según configuración) | RN-027 |
| Imputación | Asignación proporcional de un gasto fijo a un viaje mediante una regla versionada | RF-037, RN-030..033, ADR-002 |
| Costo total | Variables válidos + fijos imputados | RN-034 |
| Margen neto | Ingreso − costo total | RN-035 |
| Costo por km / Ingreso por km | Requieren kilometraje válido; si falta → `datosIncompletos=true`, nunca definitivo | RN-036/037, CA-014 |
| Cierre operativo | Fin de la operación física del viaje (km final registrado) | análisis §27 |
| Cierre financiero | Bloqueo de modificaciones económicas; distinto del cierre operativo | análisis §28, RN-054..056, DA-008/009 |

---

## 9. Arquitectura

| Término | Definición |
|---|---|
| Bounded Context | Frontera de dominio con propiedad exclusiva de sus datos. Canónicos: **Operación Logística, Finanzas, Telemetría, Mantenimiento, Identidad y Acceso, Auditoría y Configuración** (architecture-overview §5) |
| ACL (Anti-Corruption Layer) | Capa que traduce protocolos de fabricantes al modelo interno común; materializa PA-01 |
| Telemetry Ingress / Processor | Recepción-validación-encolado / normalización-dedupe-procesamiento (única pieza fuera del monolito modular, ADR-004) |
| PA-xx | Principios arquitectónicos PA-01..PA-08 (architecture-overview §2) |
| DA-xxx | Decisión abierta de análisis/arquitectura; cada DA tiene ADR responsable |
| ADR | Architecture Decision Record. **Los IDs son inmutables** una vez publicados; decisiones nuevas toman el siguiente número libre |
| Monolito modular | Estilo V1 (ADR-004): un despliegue de API con módulos por contexto + workers asíncronos para IoT/jobs |
| Almacén de telemetría | Particiones mensuales dentro de PostgreSQL (ADR-003). DA-011 quedó **superada por ADR-003** |

---

## 10. Registro de decisiones de terminología

| ID | Decisión | Estado |
|---|---|---|
| D-T01 | Nombres de rol canónicos = perfiles funcionales RN-004; los IDs RBAC de UX son implementación | ✅ Vigente |
| D-T07 | Roles de usuario finales = 3 (admin, operador, mecanico); se elimina rol `CONDUCTOR` (solo entidad de dominio) y se fusiona `GESTOR_FINANCIERO` en `OPERADOR_DESPACHO` | ✅ Vigente |
| D-T02 | `DESPACHADO` (UX UF-001) → normalizado a `PROGRAMADO` | ✅ Vigente; corregir en Fase 4 |
| D-T03 | Deduplicación por `id_mensaje` único global (prevalece sobre clave compuesta con ventana de telemetria-view §8.2) | ✅ Vigente; corregir en Fase 5 |
| D-T04 | Alertas de velocidad/pánico/geocerca: fuera de alcance V1; solo mención como evolución futura | ✅ Vigente |
| D-T05 | Segundo `RN-006` (Identificación única del vehículo) será renumerado a `RN-057` en la división modular de requerimientos | ✅ Vigente; aplicar en Fase 1 |
| D-T06 | `DA-011` (tecnología almacén telemetría) marcada *Superseded by ADR-003* | ✅ Vigente; aplicar en Fase 5 |
| D-T08 | El segundo `RN-006` (antes renumerado a `RN-057` por D-T05) colisionaba con la regla de fuente oficial de kilometraje (también `RN-057`); se renumeró a **`RN-063`**. La regla de kilometraje conserva `RN-057` (mayor número de referencias) | ✅ Vigente |
| D-T09 | Fuente de telemetría del MVP = smartphone (`MOBILE_GPS`, ADR-011). Traccar Client = herramienta de validación; Traccar Client SDK = resuelto (DA-012, 2026-08-28). Frecuencia 30 s = resuelta (DA-004, VT-TELE-001). Prohibido documentar dependencia del SCTF respecto de Traccar | ✅ Vigente |
| D-T10 | Estados de comunicación del dispositivo = `ONLINE` / `SILENCIO_RECIENTE` / `OFFLINE`; derivado de `last_seen_at`; distinto del estado operativo del vehículo | ✅ Vigente |
| D-T11 | `idMensaje` (id_mensaje) determinístico: función de `deviceId + timestamp`; garantiza idempotencia de retransmisión del cliente móvil (RF-102, RN-066) | ✅ Vigente |

---

## 11. Registro de identificadores

| Prefijo | Significado | Definido en | Rango actual |
|---|---|---|---|
| `RF-` | Requisito funcional | 01-requerimientos | 001–107 |
| `RNF-` | Requisito no funcional | 01-requerimientos | 001–068 |
| `RN-` | Regla de negocio | 01-requerimientos | 001–066 (057 = fuente oficial km; 063 = identificación vehículo, ex RN-057 por D-T08) |
| `UC-` | Caso de uso | 01-requerimientos | 001–022 |
| `US-` | Historia de usuario | 01-requerimientos | 001–041 |
| `CA-` | Criterio de aceptación | 01-requerimientos | 001–039 |
| `R-` | Riesgo | 02-analisis | 001–021 (013–021 = telemetría móvil) |
| `RES-` | Restricción | 02-analisis | 001–011 |
| `SUP-` | Supuesto | 02-analisis | 001–006 |
| `DA-` | Decisión abierta | 02-analisis | 001–012 (011 superada por ADR-003) |
| `KPI-` | Indicador de éxito | 00-product | 001–008 (004–008 = telemetría móvil) |
| `PA-` | Principio arquitectónico | 04-arquitectura | 01–08 |
| `ADR-` | Decision Record arquitectura | 04-arquitectura/05-decisiones | 001–011 + ADR-DB-001 |
| `UF-` | Flujo de usuario | 03-ui-ux | 001–004 |
| `PERF-` / `E2E-` / `TC-` | Escenarios de prueba | 08-pruebas | PERF 01–07 · E2E 01–07 · TC-UNIT 001–031 · TC-INT 001–037 · TC-FIELD 001–002 · TC-SEC 001–006 |

---

## 12. Personas ↔ Roles

| Persona (UX) | Rol canónico |
|---|---|
| Carlos Mendoza | Administrador (admin) |
| Sofía Gómez | Operador (operador) |
| Laura Restrepo | Operador (operador) — asume funciones financieras fusionadas |
| Jorge Benítez | Encargado de Mantenimiento (mecanico, opcional, RN-005) |

> **Nota:** El conductor (p. ej. Roberto Silva) es una **entidad de dominio** gestionada por el Administrador; no es usuario del sistema ni tiene credenciales ni rol. Sus datos personales se protegen según security-architecture §9.3.
