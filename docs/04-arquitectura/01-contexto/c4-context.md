# C4 — Nivel 1: Diagrama de Contexto (System Context)

**Producto:** Sistema de Control y Telemetría de Flotas (SCTF)  
**Versión:** 1.0  
**Estado:** Aprobado  
**Fecha:** Agosto 2026  
**Documento Relacionado:** `04-arquitectura/architecture-overview.md`

---

## 1. Propósito

El **Diagrama de Contexto del Sistema (System Context)** constituye el primer nivel de abstracción del modelo C4. Su propósito es definir los límites del **SCTF**, mostrando cómo encaja en el entorno operativo de una empresa de transporte de carga, quiénes son sus usuarios finales (humanos), qué dispositivos de telemetría interactúan con él (IoT) y con qué servicios externos se integra.

---

## 2. Diagrama C4 — Nivel 1 (System Context)

```mermaid
graph TD
    classDef person fill:#084298,stroke:#052c65,color:#fff,stroke-width:2px;
    classDef system fill:#1168bd,stroke:#0b4884,color:#fff,stroke-width:2px;
    classDef external fill:#6c757d,stroke:#495057,color:#fff,stroke-width:2px;
    classDef iot fill:#198754,stroke:#146c43,color:#fff,stroke-width:2px;

    U_Admin["<b>Administrador (admin)</b><br/>[Persona]<br/>Gestiona unidades, conductores (entidad), usuarios, configuración, alertas operativas y cierres financieros."]:::person
    U_Oper["<b>Operador (operador)</b><br/>[Persona]<br/>Planifica, asigna y monitorea viajes; gestiona mantenimiento y finanzas (Ver+Modificar)."]:::person
    U_Mec["<b>Encargado de Taller</b><br/>[Persona (Opcional)]<br/>Gestión técnica de OTs y mantenimientos en patio."]:::person

    GPS["<b>Smartphone del Conductor — SCTF Mobile Tracking App</b><br/>[Sistema Hardware IoT]<br/>App propietaria (React Native + Traccar Client SDK) que transmite posición cada 30 s en segundo plano (ADR-011 aprobada; sin odómetro)."]:::iot

    SCTF["<b>Sistema de Control y Telemetría de Flotas (SCTF)</b><br/>[Sistema de Software]<br/>Centraliza la operación logística, telemetría IoT, mantenimientos preventivos y análisis financiero."]:::system

    Maps["<b>Servicio de Mapas y Geocodificación</b><br/>[Sistema Externo]<br/>Renderizado de mapas vectoriales y cálculo de rutas."]:::external
    Storage["<b>Almacenamiento de Archivos (S3)</b><br/>[Sistema Externo]<br/>Almacena imágenes de evidencias de gastos y documentos de flota."]:::external
    Notify["<b>Servicio de Notificaciones</b><br/>[Sistema Externo]<br/>Envío de alertas e informativos por Email, SMS o Push."]:::external

    U_Admin -->|Monitorea flota, configura parámetros y gestiona OTs y cierres| SCTF
    U_Oper -->|Programa viajes, gestiona mantenimiento y finanzas, atiende alertas| SCTF
    U_Mec -->|Consulta OTs y registra repuestos/intervenciones| SCTF

    GPS -->|Envía posición, velocidad y batería cada 30 s (HTTPS, X-Device-Key)| SCTF

    SCTF -->|Solicita capas de mapa y rutas| Maps
    SCTF -->|Guarda y recupera fotos de vales y comprobantes| Storage
    SCTF -->|Dispara alertas operativas y notificaciones| Notify
