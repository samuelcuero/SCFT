# ADR-006 — Autenticación y control de acceso

- **ID:** ADR-006
- **Fecha:** 2026-08-24
- **Estado:** 🔶 Propuesta
- **Contexto de origen:** RF-001…007, RNF-010…016, RN-001…005

## Contexto

Dos poblaciones autenticadas (usuarios interactivos y dispositivos IoT) con requisitos distintos; roles de usuario finales definidos en RN-004 (3 roles: `ADMIN_FLOTA`, `OPERADOR_DESPACHO` —este absorbe Mantenimiento y Finanzas—, `MECANICO_TALLER` opcional) con delegación de mantenimiento (RN-005). El Conductor NO es población autenticada (es entidad de dominio).

## Decisión propuesta

- **Usuarios:** token firmado de corta vida + refresh revocable server-side; hash adaptativo de credenciales (argon2/bcrypt); bloqueo por intentos repetidos.
- **Dispositivos:** API-key por dispositivo (hash), rotable/revocable, válida solo contra el endpoint de ingesta.
- **Autorización:** RBAC granular `rol → permiso → endpoint/recurso`, enforcement exclusivo en servidor; la SPA solo oculta.

## Alternativas consideradas

| Alternativa | Por qué no |
|-------------|-----------|
| Sesiones solo-cookie sin tokens | Complica clientes futuros (API-first) y revocación fina |
| Permisos hardcodeados por rol | Viola configurabilidad (RNF-052) y evolución de perfiles |
| Un único rol admin | Viola separación de funciones financiera/logística |

## Consecuencias

+ Cumple gestión de sesiones (RNF-015) y auditoría de seguridad (RNF-016).
+ Superficie IoT aislada del API de negocio.
− Requiere semillero de roles/permisos en migración inicial (`schema.md` §3.1).
