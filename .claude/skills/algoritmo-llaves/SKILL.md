---
name: algoritmo-llaves
description: Reglas de negocio e invariantes del algoritmo de llaves (bracket de eliminación directa), clasificación de competidores en categorías, BYEs, registrar ganador y estado derivado de la categoría. Usar antes de tocar BracketGeneratorService, ClasificadorCompetidores, GenerarLlaves, RegistrarGanador o cualquier historia de llaves (H0010, H0011, H0012).
---

# Algoritmo de llaves (bracket)

Es el core del proyecto (H0005). **El código es la fuente de verdad**; esta skill explica las reglas y el
porqué, que no se leen en el código.

| Pieza | Archivo |
|---|---|
| Algoritmo (función pura) | `backend/TorneoDeportivo.Application/Features/Llaves/BracketGeneratorService.cs` |
| Clasificador | `backend/TorneoDeportivo.Application/Features/Llaves/ClasificadorCompetidores.cs` |
| Casos de uso | `Features/Llaves/Commands/{GenerarLlaves,RegistrarGanador}` · `Queries/GetBracket` |
| Tests del algoritmo | `BracketGeneratorServiceTests.cs` (10 casos, ver abajo) |
| Entidad | `Domain/Entities/LlaveCompetencia.cs` → tabla `llaves_competencia` |

## Reglas de negocio

1. **Eliminación directa** (single-elimination). Sin repechaje ni doble eliminación.
2. **Tamaño = siguiente potencia de 2** ≥ n. Rondas = log₂(tamaño). BYEs = tamaño − n.
3. **Mezcla aleatoria**, sin cabezas de serie (`OrderBy(Random.Shared.Next())`).
4. **Los BYEs van solo en la ronda 1 y repartidos uniformemente** entre los matches
   (`esBye[k * matchesRonda1 / byes]`). Nunca dos slots vacíos en el mismo match: un "BYE vs BYE"
   dejaría un hueco que propaga un `null` hacia la final.
5. Un match con BYE nace en estado `Bye`, con `GanadorId = Competidor1Id`, y **se propaga en el acto**
   a la ronda siguiente.
6. **Propagación:** el ganador de `(ronda, pos)` va a `(ronda+1, pos/2)`; slot 1 si `pos` es par, slot 2
   si es impar (`BracketGeneratorService.Propagar`).
7. **1 competidor** → lista vacía: campeón directo, sin matches. **0** → excepción.
   ⚠️ H0012 cambia cómo se representa al campeón directo (ver `docs/backlog.md`).

## Clasificación (first-fit)

- Los competidores se cargan **sin categoría**; al generar llaves cada uno va a la **primera categoría
  que encaja** por sexo, edad, peso y graduación (`ClasificadorCompetidores.Encaja`).
- Los rangos pueden ser abiertos (`null` en min = "hasta X", `null` en max = "X en adelante"). El peso
  solo aplica a Combate.
- **Fail-closed:** si una graduación no parsea, el competidor **no encaja**. Queda visible en
  "sin categoría" en vez de colarse en una categoría cuyo rango no se pudo verificar.
- Solo se consideran categorías **sin llaves**: si no, el competidor quedaría con categoría pero fuera
  del bracket (invisible).
- ⚠️ **H0011** pasa la relación competidor↔categoría a N—N y deroga el first-fit.

## Estados y guards (H0009)

| Operación | Exige | Si no |
|---|---|---|
| Generar llaves | Torneo en **Borrador** | 409 |
| Registrar ganador | Torneo **Activo** | 409 |
| Registrar ganador | Match con **sus dos competidores** definidos | 409 |
| Registrar ganador | Match no `Finalizado` ni `Bye` (**un match no se reabre**) | 409 |
| Registrar ganador | Ganador ∈ {competidor1, competidor2} | 409 |

- **Un match no se reabre** porque cambiar un ganador después de que avanzó dejaría al perdedor
  propagado aguas abajo.
- Al registrar ganador, el match actual y el de la ronda siguiente se guardan en **un solo
  `SaveChanges`** (`UpdateRangeAsync`): por separado, un fallo deja el bracket a medio avanzar.
- **`EstadoCategoria` se deriva de los matches**, no se setea a mano:
  `SinLlaves → LlavesGeneradas` (al generar) `→ EnCurso` (primer resultado) `→ Finalizada` (todos los
  matches `Finalizado` o `Bye`). `Categoria.LlavesGeneradas` es una propiedad calculada
  (`Estado >= LlavesGeneradas`), ignorada por EF.
- Tras registrar, se emite `MatchActualizado` por SignalR al grupo `torneo-{id}` (`IBracketNotifier`).

## Regenerar llaves

**Hoy no se puede**: una categoría con `Estado >= LlavesGeneradas` no se regenera y no existe "borrar
llaves". **H0010 cambia esta regla** (borrar llaves de una categoría, solo con el torneo en Borrador):
al implementarla, actualizar esta sección.

## Tests obligatorios (ya existen; no romperlos)

```
2 competidores → 1 ronda, 1 match, 0 byes         6 → 3 rondas, 7 matches, 2 byes
4 → 2 rondas, 3 matches, 0 byes                    8 → 3 rondas, 7 matches, 0 byes
3 → 2 rondas, 3 matches, 1 bye                     1 → campeón directo, 0 matches
0 → lanza excepción                                 Los BYEs no quedan juntos
Todos los competidores quedan ubicados en ronda 1   El ganador del BYE avanza a la ronda 2
```

Cualquier cambio al algoritmo agrega su caso acá y en `BracketGeneratorServiceTests.cs`.
