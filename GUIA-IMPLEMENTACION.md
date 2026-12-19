# Guía: trabajar este proyecto con Claude Code

**Proyecto:** Sistema de Gestión de Torneos Deportivos de Contacto (Taekwondo)
**Autor del documento de proyecto:** Miguel Racedo | UTN FRBA K4051 | 2025
**Última revisión de esta guía:** diciembre 2026 (reorganización de skills y subagentes)

---

## Las piezas y para qué sirve cada una

```
torneo-deportivo/
├── CLAUDE.md                  ← se carga SIEMPRE: decisiones, reglas, mapa del repo
├── backend/CLAUDE.md          ← se carga al trabajar en /backend
├── frontend/CLAUDE.md         ← se carga al trabajar en /frontend
├── HANDOFF.md                 ← local, no versionado: en qué quedó la última sesión
├── docs/backlog.md            ← historias pendientes, orden y deuda técnica
├── docs/Hxxxx-*.pdf           ← decisiones de cada historia terminada
└── .claude/
    ├── settings.json          ← permisos compartidos (versionado)
    ├── settings.local.json    ← permisos de tu máquina (no versionado)
    ├── skills/<nombre>/SKILL.md
    └── agents/<nombre>.md
```

| Pieza | Cuándo la lee Claude | Qué poner ahí |
|---|---|---|
| **CLAUDE.md** | Siempre, en cada sesión | Lo que necesita saber para *cualquier* tarea: decisiones vigentes, reglas no negociables, dónde está cada cosa. Corto: cada línea cuesta contexto en todas las sesiones. |
| **Skill** | Cuando la tarea coincide con su `description`, o cuando la invocás con `/nombre` | Conocimiento especializado (algoritmo de llaves, esquema de BD, patrones) o un flujo de trabajo (implementar, revisar, documentar). |
| **Subagente** | Cuando la sesión principal le delega una tarea | Un trabajador con su propio contexto, sus herramientas y su modelo. Devuelve solo el resultado. |
| **settings.json** | Siempre | Qué comandos corre Claude sin preguntarte y cuáles tiene prohibidos. |

**Regla de oro:** si tenés que explicarle algo a Claude más de una vez, va escrito en algún lado. Si vale
para todo, al `CLAUDE.md`; si vale para un área, a una skill.

---

## Los comandos del día a día

| Comando | Cuándo |
|---|---|
| `/implementar-historia H0010` | Para arrancar una historia del backlog. Hace todo el ciclo y te consulta las decisiones que son tuyas. |
| `/revisar-historia` | Antes de commitear: revisa que se cumplan las reglas del proyecto. |
| `/code-review` | Nativo de Claude Code: busca bugs de lógica. Complementa al anterior. |
| `/documentar-historia H0010` | Si querés regenerar el PDF de una historia. |
| `/cerrar-sesion` | Al terminar el día: deja `HANDOFF.md` con el estado verificado. |

Al empezar una sesión: *"Leé el HANDOFF.md y ponete en contexto"*.

---

## Cómo se reparten el trabajo los modelos

La sesión con la que hablás corre en **Opus**: entiende la historia, diseña, escribe el código y te consulta.
Lo mecánico y lo que pide una mirada independiente lo delega en subagentes más livianos:

| Subagente | Modelo | Qué hace | Por qué separado |
|---|---|---|---|
| `explorador` | Sonnet | Antes de implementar, mapea qué archivos tocar y qué código parecido copiar | Lee 30 archivos y devuelve una página |
| `verificador` | Haiku | Compila, corre tests y lint, y devuelve solo los errores | La salida de `dotnet test` no ensucia la conversación |
| `revisor-ux` | Sonnet | Revisa los componentes contra WCAG y la regla 60-30-10 | No escribió el código, así que no lo defiende |
| `documentador` | Sonnet | Arma el PDF de decisiones con la plantilla | Es trabajo de formato, no de criterio |

**Por qué no al revés** ("un modelo barato interpreta el pedido y Opus lo ejecuta"): tu mensaje siempre
llega primero a la sesión principal, y un subagente no puede lanzar a otro. Además, interpretar un pedido
es barato y equivocarse al interpretarlo sale caro. Lo que consume tokens es leer archivos y salidas
largas, y eso es justo lo que se delega.

Los subagentes se usan porque `/implementar-historia` lo indica paso a paso. Por su cuenta, la sesión
principal delega poco.

---

## Cómo extender el sistema

**Una skill nueva** → `.claude/skills/<nombre>/SKILL.md`:

```markdown
---
name: nombre-en-kebab-case
description: Qué contiene y CUÁNDO usarla. Claude decide cargarla leyendo esta línea, así que nombrá los
  archivos, carpetas o historias que la disparan.
---
Contenido: reglas, el porqué y punteros al código (ruta:línea). Sin copiar código: se desactualiza.
```

Para un flujo que solo querés disparar a mano, agregá `disable-model-invocation: true` y usá `$ARGUMENTS`
para recibir parámetros (ver `implementar-historia`). Una skill puede traer archivos propios, como la
plantilla y el script de `documentar-historia`.

**Un subagente nuevo** → `.claude/agents/<nombre>.md`:

```markdown
---
name: nombre
description: Qué hace y cuándo delegarle.
tools: Read, Grep, Glob        # lo mínimo necesario; sin Edit/Write si es de solo lectura
model: sonnet                  # haiku para lo mecánico, sonnet para criterio acotado, opus si hace falta
---
Prompt de sistema: cómo trabajar y QUÉ FORMATO devolver (corto: el resultado vuelve a la conversación).
```

Antes de crear un subagente, preguntate si la tarea **genera mucha salida** o **necesita una mirada
independiente**. Si no, la sesión principal la hace mejor: un subagente arranca sin contexto.

---

## Por qué este stack

- **React + Vite, no Next.js:** es un dashboard privado, sin SSR ni SEO. El deploy es un SPA estático.
- **FastEndpoints, no Controllers:** una clase por endpoint (REPR), menos boilerplate y encaja con CQRS.
- **TanStack Query:** cache, refetch e invalidación sin escribir loading/error a mano.
- **React Flow:** librería específica para grafos; renderiza el bracket con pan y zoom.
- **Mapster, no AutoMapper:** API más simple, sin reflexión en runtime.
- **QuestPDF:** API fluent en C# para los reportes del Director.

---

## Tips

- **Pedir por historia, no por capa.** `/implementar-historia` ya ordena backend → frontend.
- **Revisar antes de commitear:** `/revisar-historia` + `/code-review`.
- **Cuando tomes una decisión, que quede escrita:** Claude actualiza `CLAUDE.md` y la skill en el mismo
  cambio, y el PDF de la historia guarda el porqué.
- **Si Claude "se olvida" de algo, no lo repitas en el chat:** decile en qué archivo debería estar.
