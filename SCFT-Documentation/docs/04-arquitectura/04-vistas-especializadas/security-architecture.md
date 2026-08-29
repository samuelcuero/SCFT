# Arquitectura de Seguridad

**Producto:** Sistema de Control y Telemetría de Flotas (SCTF)  
**Versión:** 1.0  
**Estado:** Finalizado (v2.0)  
**Fecha:** Agosto 2026  
**Nivel:** Vista especializada de arquitectura

---

## 1. Objetivo

Este documento define la estrategia de seguridad del SCTF, cubriendo autenticación, autorización, protección de datos, auditoría y seguridad de infraestructura. La seguridad se integra transversalmente en todas las capas del sistema, desde la recepción de telemetría hasta la presentación de datos al usuario.

El SCTF maneja información crítica:

- **Datos financieros:** Ingresos, gastos, rentabilidad por viaje.
- **Datos de ubicación:** Posiciones en tiempo real e históricas de vehículos.
- **Datos de personas:** Información de conductores y usuarios.
- **Evidencias:** Fotografías y documentos que respaldan gastos y mantenimientos.

La protección de estos datos es fundamental para la confiabilidad y adopción del sistema.

---

## 2. Alcance

Este documento cubre:

- Modelo de amenazas relevante para el SCTF.
- Autenticación de usuarios y dispositivos.
- Autorización basada en roles (RBAC).
- API Gateway / BFF como punto de control.
- Seguridad específica del subsistema de telemetría.
- Protección de datos por categoría.
- Auditoría de operaciones.
- Seguridad de archivos.
- Seguridad de infraestructura.

**No cubre:**

- Detalle de implementación de tecnologías de seguridad específicas.
- Análisis de vulnerabilidades de código.
- Cumplimiento normativo específico (a menos que se indique).

---

## 3. Relación con otras vistas

| Documento | Relación |
|-----------|----------|
| `architecture-overview.md` | Define PA-08 (Seguridad por roles) y PA-06 (Auditoría por defecto). Esta vista detalla cómo se implementan. |
| `data-architecture.md` | Define qué datos existen y quién es dueño. Esta vista define cómo se protegen. |
| `telemetria-architecture.md` | Define el flujo de telemetría. Esta vista define la seguridad de dispositivos y mensajes. |
| `integration-architecture.md` | Define las integraciones externas. Esta vista define cómo se protegen las comunicaciones. |
| `deployment-architecture.md` | Define dónde se despliega el sistema. Esta vista define la seguridad de infraestructura. |

---

## 4. Modelo de Amenazas

### 4.1 Amenazas Identificadas

| ID | Amenaza | Severidad | Descripción |
|----|---------|-----------|-------------|
| **AT-01** | Acceso no autorizado | Alta | Usuarios sin credenciales acceden al sistema o a funcionalidades restringidas. |
| **AT-02** | Robo de credenciales | Alta | Credenciales de usuario comprometidas por phishing, robo de dispositivo o fuga de datos. |
| **AT-03** | Abuso de permisos | Media | Usuarios autenticados acceden a funcionalidades o datos fuera de su rol. |
| **AT-04** | Manipulación de datos financieros | Alta | Modificación no autorizada de ingresos, gastos o imputaciones. |
| **AT-05** | Exposición de ubicación | Media | Acceso no autorizado a la ubicación en tiempo real o histórica de vehículos. |
| **AT-06** | Dispositivo GPS comprometido | Media | Dispositivo GPS falsificado o comprometido que envía datos fraudulentos. |
| **AT-07** | Mensajes falsificados | Media | Mensajes de telemetría manipulados o inyectados en el sistema. |
| **AT-08** | Abuso de APIs | Media | Uso no autorizado de APIs internas o externas para extraer o manipular datos. |
| **AT-09** | Pérdida de información | Alta | Pérdida de datos por fallo de hardware, error humano o desastre. |

### 4.2 Estrategia de Mitigación

La estrategia de seguridad se basa en:

- **Defensa en profundidad:** Múltiples capas de protección.
- **Mínimo privilegio:** Los usuarios y componentes solo acceden a lo necesario.
- **Seguridad por defecto:** Las operaciones están restringidas por defecto.
- **Auditoría por defecto:** Toda operación relevante queda registrada (PA-06).

---

## 5. Autenticación

### 5.1 Inicio de Sesión

Los usuarios acceden al sistema mediante credenciales (usuario + contraseña). El proceso conceptual:

1. El usuario ingresa credenciales.
2. Se validan las credenciales contra el almacén de usuarios.
3. Si son válidas, se genera un token de sesión.
4. El token se entrega al cliente para futuras solicitudes.
5. Se registra el evento de inicio de sesión en auditoría.

### 5.2 Gestión de Sesión

| Concepto | Descripción |
|----------|-------------|
| **Token de sesión** | Credencial temporal que identifica al usuario autenticado. |
| **Expiración** | El token tiene un tiempo de vida limitado. |
| **Renovación** | El token puede renovarse antes de expirar si el usuario está activo. |
| **Invalidación** | El usuario puede cerrar sesión, invalidando el token. |

### 5.3 Expiración

- Los tokens expiran después de un periodo de inactividad configurable.
- La expiración obliga al usuario a autenticarse nuevamente.
- Se registran los eventos de expiración para auditoría.

### 5.4 Recuperación de Acceso

- Los usuarios pueden recuperar su acceso mediante un proceso de restablecimiento de contraseña.
- El proceso envía un enlace seguro por email.
- El enlace tiene un tiempo de vida limitado.
- Se registra el evento de restablecimiento.

### 5.5 Protección de Credenciales

- Las contraseñas se almacenan como hashes con salt (nunca en texto plano).
- Se aplican políticas de complejidad de contraseña.
- Se prevenir ataques de fuerza bruta con bloqueo temporal.
- Las contraseñas por defecto se obligan a cambiar en el primer inicio de sesión.

> **Nota:** La tecnología específica de autenticación (JWT, sesiones, OAuth) se definirá al resolverse las decisiones de infraestructura.

---

## 6. Autorización

### 6.1 Modelo RBAC (PA-08)

El acceso a funcionalidades y datos se controla mediante Roles y Permisos:

```mermaid
graph LR
    subgraph RBAC
        User["Usuario"]
        Role["Rol"]
        Permission["Permiso"]
        Resource["Recurso"]
    end

    User -->|tiene| Role
    Role -->|incluye| Permission
    Permission -->|accede a| Resource
```

### 6.2 Roles Principales

| Rol | Descripción | Permisos típicos |
|-----|-------------|------------------|
| **Administrador (admin)** | Rol raíz: gestión completa de la flota, configuración, alertas y usuarios. | CRUD de vehículos, conductores (entidad), planes de mantenimiento. Gestión de usuarios y roles. Cierre y reapertura financiera con trazabilidad. |
| **Operador (operador)** | Único rol operativo; planificación, monitoreo, **y Ver+Modificar Mantenimiento y Finanzas**. | Crear/modificar viajes. Asignar vehículos y conductores. Monitoreo en mapa. **Registrar/modificar gastos e imputaciones operativas. Gestionar planes y OTs de mantenimiento. Reapertura de cierres autorizada.** |
| **Mecánico / Taller (mecanico, opcional)** | Gestión de mantenimientos. | Consulta de OTs. Registro de intervenciones y repuestos. |

### 6.3 Permisos Detallados

Los permisos se definen a nivel de:

- **Funcionalidad:** Qué puede hacer el usuario (crear, modificar, eliminar, consultar).
- **Datos:** A qué datos puede acceder (propios, de su equipo, de toda la flota).

**Ejemplo de restricción de datos:**

| Rol | Acceso a gastos de viaje |
|-----|--------------------------|
| Operador (operador) | Todos los gastos (Ver+Modificar) |
| Administrador (admin) | Todos los gastos |

### 6.4 Rol de Mecánico (Opcional)

Conforme a PA-08, el rol de Mecánico es opcional:

- Si la empresa no tiene taller propio, el rol no se activa.
- Los permisos de mantenimiento son absorbidos por el Administrador de Flota.
- La configuración del sistema permite habilitar/deshabilitar el rol.

---

## 7. API Gateway / BFF

### 7.1 Funciones de Seguridad

El API Gateway / BFF actúa como punto de entrada único y aplica las siguientes funciones de seguridad:

| Función | Descripción |
|---------|-------------|
| **Autenticación** | Valida el token de sesión en cada solicitud. Rechaza solicitudes no autenticadas. |
| **Autorización** | Verifica que el usuario tenga permisos para la operación solicitada. |
| **Validación** | Valida que los parámetros de entrada cumplan con el contrato definido. |
| **Control de acceso** | Aplica restricciones de acceso por rol y por datos. |
| **Rate limiting** | Limita el número de solicitudes por usuario/período para prevenir abuso. |
| **Protección de endpoints** | Los endpoints internos no son accesibles directamente desde el exterior. |

### 7.2 Diagrama de Seguridad de API

```mermaid
sequenceDiagram
    participant Client as Cliente (Web/PWA)
    participant GW as API Gateway / BFF
    participant Auth as Servicio de Autenticación
    participant Domain as Domain Services

    Client->>GW: Solicitud con token
    GW->>GW: Validar token
    alt Token inválido/expirado
        GW-->>Client: 401 No autenticado
    else Token válido
        GW->>GW: Verificar permisos
        alt Sin permisos
            GW-->>Client: 403 No autorizado
        else Con permisos
            GW->>Domain: Enviar solicitud
            Domain-->>GW: Respuesta
            GW-->>Client: Respuesta
        end
    end
```

---

## 8. Seguridad de Telemetría

### 8.1 Autenticidad de Dispositivos

Cada dispositivo GPS debe estar registrado en el sistema antes de que sus mensajes sean procesados:

1. El administrador registra el dispositivo (IMEI/ID) y lo asocia a un vehículo.
2. El Telemetry Ingress verifica que el dispositivo esté registrado.
3. Los mensajes de dispositivos no registrados se rechazan y se registra como evento de seguridad.

### 8.2 Validación de Mensajes

Los mensajes de telemetría se validan en múltiples capas:

| Capa | Validación | Acción ante fallo |
|------|------------|-------------------|
| Telemetry Ingress | Integridad del mensaje, dispositivo registrado | Rechazo inmediato |
| Anti-Corruption Layer | Tipos de datos, conversión de formatos | Rechazo con registro |
| Normalización | Campos obligatorios, rangos válidos | Rechazo con registro |

### 8.3 Protección contra Replay

Los mensajes de telemetría son susceptibles a ataques de replay (reenvío de mensajes legítimos). Las protecciones incluyen:

- **Ventana de deduplicación:** Mensajes con timestamp fuera de la ventana se descartan.
- **Secuenciación:** Si el dispositivo proporciona número de secuencia, se valida la secuencia.
- **Timestamps:** Se valida que los timestamps no sean futuros (con tolerancia).

### 8.4 Aislamiento de Protocolos

La Anti-Corruption Layer (ACL) asegura que los protocolos de fabricantes no contaminen el dominio interno (PA-01). Esto previene:

- Inyección de código a través de protocolos propietarios.
- Manipulación de datos mediante formatos no validados.
- Exposición de información interna a través de respuestas a dispositivos.

### 8.5 Validación de Origen

Cuando es posible, se valida el origen de los mensajes:

- **Dirección IP del dispositivo:** Se verifica contra rangos conocidos del fabricante.
- **Patrones de comunicación:** Se detectan anomalías en la frecuencia o patrón de mensajes.

> **Nota:** La validación de origen depende de las capacidades del fabricante GPS y no es universalmente aplicable.

---

## 9. Protección de Datos

### 9.1 Datos Financieros

| Medida | Descripción |
|--------|-------------|
| **Acceso restringido** | Solo Operador (operador) y Administrador (admin) acceden a datos financieros completos (el rol Analista Financiero fue fusionado en Operador, D-T07). |
| **Integridad** | Los datos financieros tienen integridad referencial estricta. |
| **Inmutabilidad post-cierre** | Una vez cerrado un viaje financieramente, los datos no se modifican sin autorización (DA-008 resuelta por ADR-010). |
| **Auditoría** | Toda modificación de datos financieros queda registrada con valores anterior/posterior. |

### 9.2 Datos de Ubicación

| Medida | Descripción |
|--------|-------------|
| **Acceso por rol** | Solo usuarios autorizados (Operador, Administrador) acceden a ubicación en tiempo real. |
| **Historial restringido** | El histórico de ubicaciones tiene acceso limitado. |
| **Sin exportación masiva** | La exportación de datos de ubicación está restringida. |

### 9.3 Información de Conductores

| Medida | Descripción |
|--------|-------------|
| **Acceso por necesidad** | Solo usuarios que gestionan conductores acceden a su información personal. |
| **Datos sensibles** | Licencia, identificación y otros datos sensibles están protegidos. |
| **RGPD/Leyes de protección** | Se aplican las normativas de protección de datos personales aplicables. |

### 9.4 Credenciales

| Medida | Descripción |
|--------|-------------|
| **Almacenamiento seguro** | Las contraseñas se almacenan como hashes con salt. |
| **Transmisión segura** | Las credenciales se transmiten exclusivamente por canales cifrados. |
| **Rotación** | Las contraseñas se pueden forzar a rotar periódicamente. |

### 9.5 Evidencias Fotográficas

| Medida | Descripción |
|--------|-------------|
| **Control de acceso** | Solo usuarios autorizados acceden a las evidencias. |
| **Integridad** | Las evidencias se almacenan con hashes para verificar que no han sido modificadas. |
| **Retención** | Las evidencias se conservan según la política de retención del dominio. |

---

## 10. Auditoría

### 10.1 Operaciones Auditables

Conforme a PA-06 (Auditoría por defecto), las siguientes operaciones quedan registradas:

| Categoría | Operaciones |
|-----------|-------------|
| **Acceso** | Inicio de sesión, cierre de sesión, intentos fallidos, restablecimiento de contraseña. |
| **Datos financieros** | Creación, modificación, eliminación de ingresos, gastos, imputaciones. Cambios de estado. |
| **Datos operativos** | Cambios de estado de vehículo, creación/modificación de viajes. |
| **Configuración** | Cambios de parámetros del sistema, creación de usuarios, asignación de roles. |
| **Telemetría** | Mensajes rechazados, discrepancias, reconexiones de dispositivos. |
| **Archivos** | Subida, consulta, eliminación de evidencias y documentos. |

### 10.2 Registro de Auditoría

Cada evento de auditoría contiene conceptualmente:

| Campo | Descripción |
|-------|-------------|
| `timestamp` | Fecha/hora del evento |
| `user_id` | Usuario que realizó la operación |
| `action` | Acción realizada (CREATE, UPDATE, DELETE, LOGIN, etc.) |
| `entity_type` | Tipo de entidad afectada |
| `entity_id` | Identificador de la entidad |
| `previous_value` | Valor anterior (para cambios) |
| `new_value` | Valor nuevo (para cambios) |
| `ip_address` | Dirección IP de origen |
| `result` | Éxito o fallo de la operación |

### 10.3 Protección de Auditoría

- Los logs de auditoría son **inmutables** una vez escritos.
- No pueden ser modificados ni eliminados por usuarios.
- Se almacenan en un almacén separado del OLTP principal.

---

## 11. Seguridad de Archivos

### 11.1 Control de Acceso

| Tipo de archivo | Acceso permitido |
|-----------------|------------------|
| Fotografías de gastos | Operador (operador), Administrador (admin) |
| Documentos de mantenimiento | Mecánico, Administrador |
| Evidencias de estado | Operador, Administrador |

### 11.2 Integridad

- Cada archivo se almacena con un hash de integridad.
- Al consultar un archivo, se verifica que el hash coincida.
- Si el hash no coincide, se notifica como posible manipulación.

### 11.3 Almacenamiento

- Los archivos se almacenan en un servicio de Object Storage (conceptualmente S3).
- El acceso al storage es exclusivamente a través del sistema (no hay acceso directo).
- Las URLs de acceso son temporales y firmadas.

---

## 12. Seguridad de Infraestructura

### 12.1 Secretos y Credenciales

| Medida | Descripción |
|--------|-------------|
| **Gestión de secretos** | Las credenciales de servicios, base de datos y APIs se almacenan en un gestor de secretos. |
| **Sin secretos en código** | Los secretos nunca se almacenan en código fuente o archivos de configuración versionados. |
| **Rotación de secretos** | Los secretos se rotan periódicamente y tras la salida de personal con acceso. |

### 12.2 Comunicaciones

| Medida | Descripción |
|--------|-------------|
| **Cifrado en tránsito** | Toda comunicación se realiza por canales cifrados (HTTPS, TLS). |
| **Cifrado en reposo** | Los datos sensibles se cifran en el almacenamiento. |
| **APIs internas** | Las comunicaciones entre componentes internos se realizan por red privada. |

### 12.3 Separación de Ambientes

| Ambiente | Descripción |
|----------|-------------|
| **Desarrollo** | Datos de prueba, sin información real. |
| **Pruebas** | Datos sintéticos, configuración similar a producción. |
| **Producción** | Datos reales, máxima protección. |

### 12.4 Mínimo Privilegio

- Cada componente del sistema solo accede a los recursos que necesita.
- Los usuarios solo acceden a las funcionalidades y datos de su rol.
- Los componentes de infraestructura tienen los mínimos permisos necesarios.

---

## 13. Diagramas

### 13.1 Modelo de Seguridad

```mermaid
graph TB
    subgraph "Capas de Seguridad"
        L1["Autenticación<br/>(¿Quién eres?)"]
        L2["Autorización<br/>(¿Qué puedes hacer?)"]
        L3["Protección de Datos<br/>(¿Qué datos puedes ver?)"]
        L4["Auditoría<br/>(¿Qué hiciste?)"]
    end

    subgraph "Actores"
        Users["Usuarios Humanos"]
        Devices["Dispositivos GPS"]
        Components["Componentes Internos"]
    end

    Users --> L1
    Devices --> L1
    Components --> L1

    L1 --> L2
    L2 --> L3
    L3 --> L4
```

### 13.2 Flujo de Acceso

```mermaid
sequenceDiagram
    participant U as Usuario
    participant GW as API Gateway
    participant Auth as Autenticación
    participant RBAC as RBAC
    participant Domain as Domain Service
    participant Audit as Auditoría

    U->>GW: Solicitud (token + request)
    GW->>Auth: Validar token
    alt Token inválido
        GW-->>U: 401
        GW->>Audit: Registrar intento fallido
    else Token válido
        Auth->>GW: Usuario identificado
        GW->>RBAC: Verificar permisos
        alt Sin permisos
            GW-->>U: 403
            GW->>Audit: Registrar acceso denegado
        else Con permisos
            RBAC->>GW: Acceso permitido
            GW->>Domain: Ejecutar operación
            Domain-->>GW: Resultado
            GW-->>U: Respuesta
            GW->>Audit: Registrar operación exitosa
        end
    end
```

### 13.3 Seguridad de Telemetría

```mermaid
flowchart TD
    A["Dispositivo GPS"] --> B{"¿Dispositivo registrado?"}
    B -->|No| C["Rechazar + registrar evento de seguridad"]
    B -->|Sí| D["Recibir mensaje"]
    D --> E{"¿Mensaje válido?"}
    E -->|No| F["Rechazar + registrar"]
    E -->|Sí| G{"¿Duplicado?"}
    G -->|Sí| H["Descartar + registrar"]
    G -->|No| I{"¿Timestamp válido?"}
    I -->|No| J["Rechazar + registrar"]
    I -->|Sí| K["Procesar mensaje"]
    K --> L["Registrar en auditoría"]
```

---

## 14. Decisiones Pendientes Relacionadas

| ID | Decisión | Impacto en Seguridad |
|----|----------|---------------------|
| **DA-008** | Condiciones de cierre financiero | Resuelta por ADR-010 (cierre manual, 5 condiciones, bloqueo de modificaciones). |
| **DA-009** | Correcciones financieras post-cierre | Resuelta por ADR-010 (matriz de autorización + trazabilidad en `reaperturas_autorizadas`). |
| **DA-010** | Monolito modular vs. microservicios | Afecta la arquitectura de autenticación y autorización (centralizada vs. distribuida). |

---

## 15. Consideraciones de Evolución

La arquitectura de seguridad está diseñada para evolucionar conforme a **PA-07 (Evolucionabilidad)**:

- **Nuevos roles:** El modelo RBAC soporta agregar nuevos roles sin modificar la estructura.
- **App móvil nativa:** El mismo modelo de autenticación y autorización se aplica a la app nativa.
- **Nuevos sensores:** La seguridad de telemetría se extiende a nuevos tipos de dispositivos.
- **Integraciones futuras:** Las APIs de integración se protegen con los mismos mecanismos.
- **Autenticación avanzada:** Se puede incorporar MFA (autenticación multifactor) sin reescribir el núcleo.

---

## 16. Inconsistencias o Decisiones que Requieren Revisión

> **Nota:** No se identificaron inconsistencias críticas entre la arquitectura de seguridad y los documentos fuente disponibles. Sin embargo, se destacan las siguientes observaciones:

1. **Tecnología de autenticación:** La sección 5 describe el proceso conceptual pero no define una tecnología específica (JWT, sesiones, OAuth). Esto es intencional ya que la decisión depende del estilo arquitectónico (DA-010).

2. **Cifrado en reposo:** La sección 12.2 menciona cifrado en reposo pero la implementación depende de la infraestructura final (DA-010, DA-011).

3. **MFA (Autenticación Multifactor):** No se incluye como requisito obligatorio en V1, pero la arquitectura permite incorporarlo en el futuro.

4. **Cumplimiento normativo:** No se han identificado requisitos de cumplimiento normativo específicos (GDPR, etc.). Deben definirse según el contexto legal del producto.
