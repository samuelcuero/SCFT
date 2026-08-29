# anexos — Material complementario

Carpeta reservada para material de apoyo de la fase 04. Arquitectura.

## Contenido previsto

| Anexo | Descripción | Estado |
|-------|-------------|--------|
| `plantilla-adr.md` | Plantilla estándar para nuevos ADRs | Pendiente |
| `glosario.md` | Términos del dominio (flete, imputación, odómetro…) | Ver `domain-model.md` por ahora |
| `estimacion-capacidad.xlsx/csv` | Hoja de cálculo DA-004/005 (flota, msg/s, retención) | Pendiente (bloqueado por DA) |
| `diagramas-fuente/` | Copias .mmd maestras y script de exportación PNG | Ver abajo |

## Generación de PNG desde los `.mmd`

Los diagramas fuente viven junto a cada documento (`**/diagramas/*.mmd`). Para exportar PNG:

```bash
# requiere Node.js
npm install -g @mermaid-js/mermaid-cli
mmdc -i context.mmd -o context.png -b transparent -s 2
```

Convención: el PNG se regenera desde el `.mmd` (fuente única); no editar PNGs a mano.
