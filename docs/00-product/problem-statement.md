# Declaración del Problema — SCTF

## Problema

Las empresas de transporte operan con baja visibilidad de sus márgenes financieros reales
y dependen de reportes manuales para conocer la ubicación de sus camiones.

## A quién afecta

- Gerentes de operaciones
- Coordinadores logísticos
- Propietarios de flotas

## Impacto actual

- **Imprecisión financiera:** cálculo del margen neto de cada viaje omitiendo gastos
  fijos y variables.
- **Mantenimiento reactivo:** ineficiencia en la programación por falta de registro
  automatizado de kilometraje.
- **Tiempos muertos e incertidumbre:** disponibilidad real de la flota desconocida
  (*En ruta*, *En mantenimiento*, *Disponible*).

## Solución propuesta

Una plataforma centralizada web/móvil conectada a dispositivos de rastreo que automatice:

1. Recolección de kilometraje.
2. Monitoreo geográfico en tiempo real.
3. Balance de ingresos y gastos por viaje.

## Restricciones identificadas

- El MVP tiene un presupuesto limitado para hardware telemático.
- La adquisición de dispositivos GPS dedicados **no** forma parte del presupuesto inicial.
- Los conductores deben tener interacción mínima con el sistema.
- La telemetría debe poder operar en segundo plano durante la operación (pantalla apagada).

> Estas restricciones justifican la decisión de usar el GPS/GNSS del smartphone del
> conductor como fuente de telemetría del MVP (ADR-011), con frecuencia nominal
> inicial de **30 segundos** y cliente **React Native + Traccar Client SDK**.
> Segundo plano, pantalla apagada y consumo siguen pendientes de VT-TELE-001.

## Trazabilidad

Origen: visión del producto §3. Consumido por `01-requerimientos/` (RF-008..024,
RF-045..060, RN-008..023) y `02-analisis/` (entidad Vehículo, procesos de inicio/
cierre de viaje, riesgos R-001/R-003/R-004).
