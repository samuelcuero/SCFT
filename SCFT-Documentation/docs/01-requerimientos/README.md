# Requerimientos del SCTF

## Proposito

Esta carpeta define el comportamiento funcional, las restricciones de calidad y las
reglas de negocio del Sistema de Control y Telemetria de Flotas. Es la fuente de
entrada para el analisis de dominio, UX, arquitectura, datos, API y pruebas.

## Lectura recomendada

1. [srs.md](srs.md) para alcance, convenciones e inventario.
2. [requisitos-funcionales.md](requisitos-funcionales.md) para capacidades del sistema.
3. [requisitos-no-funcionales.md](requisitos-no-funcionales.md) para atributos de calidad.
4. [reglas-de-negocio.md](reglas-de-negocio.md) para invariantes del dominio.
5. [casos-de-uso.md](casos-de-uso.md), [historias-de-usuario.md](historias-de-usuario.md) y [criterios-de-aceptacion.md](criterios-de-aceptacion.md).
6. [matriz-trazabilidad.md](matriz-trazabilidad.md) para verificar cobertura.

## Convenciones

- Los identificadores `RF`, `RNF`, `RN`, `UC`, `US` y `CA` son estables.
- El segundo `RN-006` del documento original fue renumerado a `RN-057` (D-T05) y, tras detectarse una colision con la regla de fuente oficial de kilometraje (tambien `RN-057`), fue renumerado nuevamente a `RN-063`. Ver [glossary.md](../glossary.md), D-T05 y D-T08.
- Los estados canónicos se mantienen en MAYUSCULAS_CON_GUION_BAJO y se definen en [glossary.md](../glossary.md).
- Este conjunto documental esta en estado **borrador para validacion**.

## Entradas y salidas

| Tipo | Documento |
|---|---|
| Entradas | `00-product/`, decisiones de negocio y feedback de stakeholders |
| Salidas | `02-analisis/`, `03-ui-ux/`, `04-arquitectura/`, `05-base-datos/`, `06-api/`, `08-pruebas/` |
