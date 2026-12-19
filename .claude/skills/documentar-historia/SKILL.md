---
name: documentar-historia
description: Genera el PDF de decisiones de una historia terminada en docs/Hxxxx-slug.pdf, delegando la redacción y el render al subagente documentador. Usar al cerrar una historia o cuando el usuario pida documentarla.
argument-hint: "[ID de historia, ej. H0010]"
---

# Documentar una historia

Cada historia terminada deja un PDF en `docs/` que explica **qué se hizo y por qué**, para entenderla casi
sin leer el código. Historia: `$ARGUMENTS` (si viene vacío, es la que se acaba de implementar en esta
conversación).

## Pasos

1. **Juntá el material** (lo hace la sesión principal, que tiene el contexto):
   - Título, épica, puntos y rol, de `CLAUDE.md` / `docs/backlog.md`.
   - Las **decisiones de diseño** tomadas: qué se decidió, qué alternativa se descartó y por qué, y qué
     consecuencia tiene. Es lo más importante y lo que el subagente no puede reconstruir solo.
   - Archivos creados o modificados (`git diff --stat` contra el commit anterior a la historia).
   - Guards y mensajes 409/404 nuevos, la migración si la hubo, y los tests agregados.
   - Cómo probarla desde la UI.
   - Lo que quedó pendiente.
2. **Delegá en el subagente `documentador`.** Pasale el resumen anterior, el slug del archivo
   (`docs/{ID}-{titulo-en-kebab-case}.pdf`, como los existentes) y un directorio temporal de trabajo (el
   scratchpad de la sesión). Él completa `plantilla.html` y la renderiza con `render-pdf.sh`.
3. **Verificá** que el PDF exista y avisale al usuario la ruta.

Si la historia cambió una decisión de diseño vigente, recordá actualizar también `CLAUDE.md` y la skill
afectada (no es tarea del documentador).

## Estructura del documento (la impone `plantilla.html`)

Resumen → Qué se pidió → **Decisiones de diseño** (una tarjeta por decisión: qué, alternativas
descartadas, consecuencias) → Qué se implementó (tablas por capa) → Reglas y validaciones → Cómo probarlo
→ Pendientes y deuda.

## Criterios de redacción

- Español rioplatense, en prosa. Explicar el **porqué**; el qué ya está en el código.
- Mencionar archivos por ruta, sin pegar código. Como mucho una firma o un fragmento de 3 a 5 líneas cuando
  aclara algo que en prosa sería confuso.
- Una decisión por tarjeta, y solo las no obvias: "se usó FastEndpoints" no es una decisión de la historia.
- Si algo se probó a mano (curl, UI), decirlo; si no se probó, también.

## Render manual (sin el subagente)

```bash
bash .claude/skills/documentar-historia/render-pdf.sh <archivo.html> docs/H00XX-slug.pdf
```

Busca Chrome o Edge en las rutas habituales de Windows y termina con `PDF generado en: …` o con un error
explícito.
