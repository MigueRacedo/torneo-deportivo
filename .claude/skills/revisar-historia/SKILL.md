---
name: revisar-historia
description: Revisa los cambios de una historia contra las reglas propias del proyecto (arquitectura, guards, contrato de errores, reglas del frontend) y delega la revisión de accesibilidad al subagente revisor-ux. Complementa al /code-review nativo, que busca bugs.
argument-hint: "[backend | frontend | (vacío = todo)] [rango git opcional, ej. master...HEAD]"
disable-model-invocation: true
---

# Revisar historia

Revisión de **cumplimiento de las reglas del proyecto**. Para buscar bugs de lógica usá el `/code-review`
nativo de Claude Code: las dos revisiones se complementan. Argumentos: `$ARGUMENTS`.

## 1. Alcance

- Qué revisar: si no viene un rango, los cambios sin commitear (`git diff` + `git diff --cached` + archivos
  nuevos). Si no hay ninguno, el último commit (`git show HEAD`).
- Capa: `backend`, `frontend` o ambas según el argumento (por defecto, lo que haya en el diff).
- Listá los archivos tocados y separalos por capa.

## 2. En paralelo

- **Frontend visual** → lanzá el subagente `revisor-ux` con la lista de componentes y páginas tocados.
- **Mientras tanto**, revisá vos el backend y las reglas no visuales del frontend con el checklist de abajo.

## 3. Checklist del backend

Arquitectura
- [ ] El endpoint no tiene lógica: traduce y despacha por MediatR.
- [ ] Los guards están en el handler: 404 si el recurso no existe **o es de otro torneo**, 409 por estado.
- [ ] EF solo dentro de los repositorios; Application solo usa interfaces de `Domain/Interfaces/`.
- [ ] Varias entidades modificadas → un solo `SaveChanges`.

Contrato
- [ ] `Roles(...)` explícito y coherente con la tabla de `backend/CLAUDE.md`.
- [ ] Request y Command validados con las reglas compartidas (`Add{Entidad}Rules()`), sin duplicar.
- [ ] POST/PUT sin body → `EndpointWithoutRequest`.
- [ ] La identidad sale del token, nunca de la ruta o el body.
- [ ] Mensajes 409 que dicen qué pasa y qué hacer, en español.
- [ ] Los guards respetan el ciclo de vida (Borrador / Activo / Finalizado) del CLAUDE.md raíz.

Calidad
- [ ] `/// <summary>` en español en todo lo público nuevo.
- [ ] `CancellationToken` propagado; nada de `async void`.
- [ ] Mapeo con Mapster (`Adapt` / `ToResponse`), enums como string en los Response.
- [ ] Tests: happy path, 404 (inexistente y de otro torneo), cada 409, y que en los errores no se ejecute
      el efecto. Si toca el bracket, los casos de la skill `algoritmo-llaves`.
- [ ] Migración: `Up()` revisado (sin drop+add involuntario) y backfill si cambian datos existentes.

## 4. Checklist del frontend (reglas no visuales)

- [ ] Server state solo en TanStack Query; query keys centralizadas.
- [ ] Las mutaciones invalidan todo lo que su efecto cambia.
- [ ] Toda llamada pasa por `apiFetch`; errores leídos con `extraerMensajeError` / `ApiError`.
- [ ] Formularios con RHF + Zod; sin hooks condicionales ni `watch()`.
- [ ] Ruta registrada en `App.tsx` con el `RoleGuard` correcto.
- [ ] Pantalla compartida entre roles → solo endpoints abiertos a todos (regla 14).
- [ ] Páginas con los tres estados: cargando, error y vacío.
- [ ] Sin `any`.

## 5. Coherencia con la documentación

- [ ] Si cambió un endpoint o guard, está actualizado en `backend/CLAUDE.md`.
- [ ] Si cambió una regla de negocio, está actualizada la skill correspondiente y `CLAUDE.md`.
- [ ] La deuda encontrada quedó en `docs/backlog.md`.

## 6. Resultado

Uní tus hallazgos con los del `revisor-ux` en una sola lista:

```
## Resumen
Archivos revisados: N (backend X · frontend Y). Hallazgos: 🔴 A · 🟡 B · 🔵 C

## Hallazgos
- 🔴 ruta:línea — regla — qué pasa — cómo corregirlo
```

No corrijas nada sin que el usuario lo pida. Si lo pide, corregí los 🔴 primero y cerrá con el subagente
`verificador`.
