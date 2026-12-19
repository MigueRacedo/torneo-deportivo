---
name: cerrar-sesion
description: Actualiza HANDOFF.md con el estado real del trabajo al terminar una sesión - build y tests, git, migraciones pendientes, dónde quedamos y el próximo paso.
disable-model-invocation: true
---

# Cerrar la sesión

`HANDOFF.md` (raíz, **no versionado**) es lo primero que se lee al retomar. Tiene que reflejar el estado
**verificado**, no el recordado: un handoff desactualizado hace perder más tiempo que no tener ninguno.

## 1. Relevar el estado (en paralelo)

- **Build y tests** → subagente `verificador` con alcance `todo`.
- **Git** → `git status --short`, `git branch --show-current`, `git log --oneline -5`.
- **Migraciones pendientes:**
  ```bash
  cd backend && dotnet ef migrations list --project TorneoDeportivo.Infrastructure --startup-project TorneoDeportivo.API
  ```
  Las que muestran `(Pending)` no están aplicadas. Si falla porque la base no está levantada, anotá
  "migraciones: no verificado (BD apagada)" y listá solo las que se crearon en esta sesión.

## 2. Escribir HANDOFF.md

Reemplazá el contenido respetando esta estructura (mantené el bloque introductorio que explica qué va y
qué no va en el archivo):

```markdown
# HANDOFF — estado de la sesión

> (bloque introductorio existente: archivo local; qué va acá y dónde vive el conocimiento durable)

**Última actualización:** AAAA-MM-DD · Rama: `X` · Último commit: `hash mensaje`

## Estado del build
- Backend: … · tests N/N
- Frontend: build … · lint …
- Migraciones pendientes de aplicar: …
- Sin commitear: … (o "árbol limpio")

## Dónde quedamos
- Qué se hizo en esta sesión (historia, fase, fix), en 3 a 6 bullets concretos.
- Lo que quedó a medias, con el archivo donde retomar.

## Próximo paso sugerido
- Una recomendación concreta y, si hay, una alternativa.
```

## 3. Qué NO va en el HANDOFF

Decisiones de diseño (→ `CLAUDE.md` o la skill), deuda técnica (→ `docs/backlog.md`), patrones (→
skills). Si en la sesión surgió algo así y no quedó registrado en su lugar, registralo ahí y en el
HANDOFF poné solo el puntero.

## 4. Cierre

Mostrale al usuario el HANDOFF resultante en 5 líneas como máximo y avisá si hay cambios sin commitear.
