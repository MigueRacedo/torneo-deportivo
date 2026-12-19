---
name: implementar-historia
description: Implementa de punta a punta una historia de usuario del backlog (backend, frontend, tests, documentación), orquestando los subagentes explorador, verificador, revisor-ux y documentador.
argument-hint: "[ID de historia, ej. H0010]"
disable-model-invocation: true
---

# Implementar la historia $ARGUMENTS

Vos (la sesión principal, Opus) dirigís y escribís el código. Los subagentes hacen lo mecánico o lo que
necesita una mirada independiente. **Este flujo pide delegar explícitamente**: usá los subagentes en los
pasos indicados, no los saltees por costumbre.

| Subagente | Modelo | Paso | Para qué |
|---|---|---|---|
| `explorador` | sonnet | 2 | Mapa de archivos, vecinos a copiar y riesgos |
| `verificador` | haiku | 5 y 7 | Compilar, tests y lint, y devolver solo los errores |
| `revisor-ux` | sonnet | 8 | Revisión independiente de accesibilidad de la UI nueva |
| `documentador` | sonnet | 10 | PDF de decisiones |

## 1. Entender la historia

- Leé su especificación en `docs/backlog.md` y su fila en `CLAUDE.md`. Si `$ARGUMENTS` está vacío o la
  historia no figura como pendiente, preguntá antes de seguir.
- Revisá `git status` y la rama: si hay cambios sin commitear ajenos a la historia, avisá.
- Si la especificación tiene **puntos a definir** (marcados con ⚠️ o "decidir…") o el pedido es ambiguo,
  resolvelos con el usuario **antes de escribir código** (AskUserQuestion, con tu recomendación primero).

## 2. Explorar (subagente `explorador`)

Pasale la especificación completa y pedile el mapa. Para un cambio chico y acotado a 1 o 2 archivos que
ya conocés, podés saltear este paso.

## 3. Plan

Con el mapa, armá un plan corto: endpoints, migración, cambios de dominio, componentes y las **decisiones
de diseño** con su alternativa descartada. Mostráselo al usuario. Esperá confirmación solo si hay una
decisión que es suya (cambio de modelo, regla de negocio nueva, contradicción con una skill); si el camino
es claro, seguí.

## 4. Backend

Seguí la skill `patrones-backend` y las del dominio que apliquen (`algoritmo-llaves`, `esquema-bd`).
Orden: dominio → configuración de EF → migración → command/query + handler + validator → response → endpoint
+ request + validator → tests del handler.

- **Migración:** generala y revisá el `Up()`. **No la apliques sin preguntar** (`dotnet ef database update`).
- Tests: happy path, 404 (inexistente y de otro torneo), cada 409, y que en los errores no se ejecute el efecto.

## 5. Verificar backend (subagente `verificador`, alcance `backend`)

Si informa errores, corregilos y volvé a verificar hasta que esté en verde. Si informa "bloqueado por el
debugger", pedile al usuario que detenga la API o confirme que sigas sin tests.

## 6. Frontend

Seguí `patrones-frontend` y, para todo lo visual, **`ux-accesibilidad`**. Orden: tipos → `api.ts` → hook
→ componentes → página → ruta en `App.tsx` con su `RoleGuard`.

## 7. Verificar todo (subagente `verificador`, alcance `todo`)

Mismo criterio que el paso 5.

## 8. Revisión de UX (subagente `revisor-ux`)

Pasale la lista de componentes y páginas creados o modificados. Corregí todos los 🔴; los 🟡 corregilos
salvo que haya un motivo (decíselo al usuario). Si corregiste algo, volvé a correr el `verificador` con
alcance `frontend`.

## 9. Sincronizar la documentación del repo

En el mismo cambio:
- `backend/CLAUDE.md` → tabla de endpoints y guards, si cambiaron.
- `CLAUDE.md` raíz → estado de la historia y, si cambió una decisión vigente, la sección de decisiones.
- La **skill** cuya regla cambió (ej. H0010 cambia §"Regenerar llaves" de `algoritmo-llaves`).
- `docs/backlog.md` → sacar la especificación implementada y anotar la deuda nueva que hayas encontrado.

## 10. Documentar (skill `documentar-historia` → subagente `documentador`)

Pasale las decisiones del paso 3 (actualizadas con lo que cambió durante la implementación), los archivos,
los guards, los tests y cómo probarla.

## 11. Cierre

Mostrá un checklist de lo hecho (backend, frontend, tests, migración pendiente de aplicar o no,
documentación) y lo que quedó pendiente. **No commitees** salvo que el usuario lo pida. Sugerí
`/revisar-historia` antes del commit y `/cerrar-sesion` al terminar el día.
