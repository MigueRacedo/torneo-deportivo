---
name: bracket-react-flow
description: Cómo está armada la visualización del bracket en el frontend con React Flow (@xyflow/react) - layout, MatchNode, registrar ganador, las dos vistas de llaves y la actualización en vivo por SignalR. Usar antes de tocar frontend/src/components/bracket/, useBracket o las rutas de llaves.
---

# Bracket con React Flow

La lógica de datos (rondas, BYEs, propagación) está en la skill `algoritmo-llaves`. Acá va solo la
visualización. **El código es la fuente de verdad.**

| Pieza | Archivo |
|---|---|
| `Bracket` → `{ nodes, edges }` | `frontend/src/components/bracket/bracketLayout.ts` |
| Lienzo React Flow | `components/bracket/BracketView.tsx` |
| Nodo de un match | `components/bracket/MatchNode.tsx` |
| Bracket + registrar ganador (lo usan las dos vistas) | `components/bracket/BracketPanel.tsx` |
| Hooks y query keys | `frontend/src/hooks/useBracket.ts` |

## Layout

- **Izquierda → derecha**: ronda 1 a la izquierda, final a la derecha. Una columna por ronda
  (`COLUMN_WIDTH = 280`).
- El espaciado vertical **se duplica en cada ronda**: `(NODE_HEIGHT + BASE_GAP) * 2 ** rondaIdx`, con un
  offset de la mitad para centrar cada match entre sus dos "padres".
- Arista de `rounds[r][i]` a `rounds[r+1][floor(i/2)]`, tipo `smoothstep`.
- Lienzo no editable (`nodesDraggable`, `nodesConnectable`, `elementsSelectable` en `false`), con `fitView`
  y `Controls` para pan y zoom en mobile.

## Trampas (no negociables)

1. **`pointer-events-auto` en el contenedor del `MatchNode`.** Con el lienzo no editable, React Flow le
   pone `pointer-events: none` al wrapper del nodo: los botones se enfocan con Tab pero **el clic del mouse
   nunca llega**. No quitar esa clase.
2. **Dos vistas, a propósito — no unificarlas:**
   - Unitaria `/torneos/:id/categorias/:catId/llaves` → operar un bracket.
   - Consolidada `/torneos/:id/llaves?categoria=<id>` → auditar el torneo. La categoría activa va **en la
     URL** (compartible, botón "atrás", refresh estable), no en `useState`.
3. **SignalR: un `useBracketLiveUpdates(torneoId)` por página** (la consolidada usa el de `TorneoLayout`; la
   unitaria abre el suyo), que invalida con
   `bracketKeys.byTorneo` (prefijo), no con `detail`. El evento `MatchActualizado` es de alcance torneo:
   invalidar solo `detail` deja desactualizados los brackets que no se están mirando.
4. **La vista consolidada la ven todos los roles**: solo puede consumir endpoints abiertos a todos
   (regla 14 de `frontend/CLAUDE.md`).

## Presentación del match

- BYE: un renglón "*Nombre* pasa directo", con otro estilo.
- Ganador: fondo verde **y** "✓ Ganó". Nunca solo el color (WCAG, skill `ux-accesibilidad`).
- Solo el Coordinador ve los botones para elegir ganador, y solo con el torneo **Activo**
  (`puedeRegistrar`, en `BracketPanel`): en otro estado el backend responde 409.
- Elegir ganador es irreversible (un match no se reabre), así que `MatchNode` pasa por `ConfirmDialog`,
  que nombra al ganador y al rival. No registrar directo con el clic.

## Notas

- `proOptions={{ hideAttribution: true }}` está OK para uso personal o educativo; un uso comercial
  requiere licencia de React Flow Pro.
- Para brackets de más de 32 competidores habría que considerar virtualización. Para el piloto no hace falta.
