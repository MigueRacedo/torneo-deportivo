# Sistema de Gestión de Torneos de Taekwondo 🥋

Sistema web que automatiza el armado de categorías y llaves en torneos de Taekwondo en Argentina,
reemplazando el proceso en papel. Dashboard privado (SPA), sin SEO.

## Stack

- **Frontend:** React 19 + Vite + TypeScript · TanStack Query (server state) · Zustand (solo auth) ·
  React Router v7 · React Hook Form + Zod · Tailwind v4 + shadcn/ui (Base UI) · React Flow (bracket) · sonner
- **Backend:** .NET 10 / C# 14 · FastEndpoints · CQRS con MediatR · FluentValidation · Mapster ·
  EF Core 10 + Npgsql · SignalR (bracket en vivo) · QuestPDF (H0008) · JWT
- **Infra:** PostgreSQL 16 · Docker Compose. Redis y MinIO están en el compose pero **sin uso todavía**.
  No hay CI/CD.

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Reglas del backend / frontend | `backend/CLAUDE.md` · `frontend/CLAUDE.md` (se cargan al trabajar en esas carpetas) |
| Conocimiento especializado | `.claude/skills/` — se cargan solas cuando la tarea las necesita (ver abajo) |
| Historias pendientes, orden y deuda técnica | `docs/backlog.md` — **leerlo antes de implementar una historia** |
| Decisiones de cada historia hecha | `docs/Hxxxx-*.pdf` |
| Estado de la última sesión (local, no versionado) | `HANDOFF.md` |

**Skills de conocimiento** (se cargan solas según la tarea): `algoritmo-llaves` · `esquema-bd` ·
`bracket-react-flow` · `ux-accesibilidad` (obligatoria antes de tocar UI) · `patrones-backend` ·
`patrones-frontend`. Explican reglas y apuntan al código; **no copian código**. Si una historia cambia una
regla, actualizar la skill en el mismo commit.

**Flujo de trabajo** (los invoca el usuario):

| Comando | Qué hace |
|---|---|
| `/implementar-historia H00XX` | Historia de punta a punta: explorar → plan → backend → frontend → verificar → revisar UX → docs → PDF |
| `/revisar-historia` | Cumplimiento de las reglas del proyecto (complementa al `/code-review` nativo, que busca bugs) |
| `/documentar-historia H00XX` | PDF de decisiones en `docs/` |
| `/cerrar-sesion` | Actualiza `HANDOFF.md` con el estado verificado |

**Subagentes** (`.claude/agents/`). La sesión principal (Opus) dirige y escribe el código; los subagentes
hacen lo mecánico o lo que pide una mirada independiente:

| Subagente | Modelo | Para qué |
|---|---|---|
| `explorador` | sonnet | Mapa de archivos, vecinos a copiar y riesgos antes de implementar (solo lectura) |
| `verificador` | haiku | Compilación + tests + lint; devuelve solo los errores |
| `revisor-ux` | sonnet | Revisa componentes contra WCAG y las reglas del frontend (solo lectura) |
| `documentador` | sonnet | Genera el PDF de la historia con la plantilla de `documentar-historia` |

## Roles

| Rol | Puede |
|---|---|
| Coordinador | CRUD de torneos, categorías y competidores; generar llaves; registrar ganadores; cambiar el estado del torneo |
| Profesor | Ver torneos y categorías; ver **sus** alumnos (por la escuela de su usuario) |
| Director | Métricas y reporte PDF (H0008, pendiente) |

## Dominio

`Torneo → Categorías → Competidores → Llaves (matches)`. Detalle de tablas y FKs en la skill `esquema-bd`.

### Ciclo de vida del torneo (H0009)

| Estado | Se puede | Bloqueado |
|---|---|---|
| **Borrador** (planificación) | Crear/editar/eliminar categorías y competidores, generar llaves, eliminar el torneo | Registrar ganadores |
| **Activo** (competencia) | Registrar ganadores, editar los datos del torneo | Todo lo de planificación |
| **Finalizado** (cierre) | Consultar, reportes | Toda escritura (incluso editar el torneo) |

Transiciones (`PUT /api/v1/torneos/{id}/estado`, idempotente):
- Borrador → Activo: al menos una categoría con llaves.
- Activo → Finalizado: todas las categorías con llaves en `Finalizada`, o `forzar: true`.
- Activo → Borrador: solo si ninguna categoría está `EnCurso` o más (no hay resultados cargados).
- Cualquier otro salto → 409.

La categoría tiene su propio estado (`SinLlaves → LlavesGeneradas → EnCurso → Finalizada`), **derivado de
sus matches** (skill `algoritmo-llaves`).

## Decisiones de diseño vigentes

1. **Competidor desacoplado de categoría.** Se carga sin categoría (`categoria_id` nullable) y con `sexo`;
   la categoría se asigna al generar llaves, clasificándolo por atributos (first-fit). → H0011 lo pasa a N—N.
2. **Borrado físico + guards por estado** (sin soft-delete). Los guards viven en el handler: recurso de otro
   torneo → **404** (no 403); estado incorrecto → **409**. Categoría con llaves: no se edita ni se elimina.
3. **No se regeneran llaves** y no existe "borrar llaves". → Lo resuelve H0010 (solo en Borrador).
4. **Un match no se reabre**: cambiar un ganador ya propagado dejaría al perdedor aguas abajo.
5. **La identidad sale del token**: nunca aceptar del cliente un dato que identifique al dueño de los
   registros (escuela, id de usuario).

## Historias

| ID | Título | Pts | Estado |
|---|---|---|---|
| H0001–H0007 | Torneo, categorías, competidores, llaves, vistas del Profesor | — | ✅ |
| H0009 | Ciclo de vida del torneo | 8 | ✅ (falta probar E2E la vuelta a Borrador y el cierre forzado) |
| H0010 | Rehacer llaves de una categoría | 5 | Siguiente |
| H0012 | Categoría desierta | 3 | Pendiente |
| H0014 | Catálogo de escuelas (FK) | 8 | Pendiente |
| H0017 | Importar competidores desde una planilla | 8 | Pendiente |
| H0015 | Gestión de usuarios (alta de Profesores) | 5 | Pendiente |
| H0016 | Profesor responsable del competidor (FK) | 5 | Pendiente |
| H0008 | Reporte PDF del Director | 8 | Pendiente |
| H0011 | Doble participación Combate + Formas (N—N) | 13 | Pendiente |
| H0013 | Tablas filtrables/ordenables/paginadas | 5 | Pendiente |

El orden de la tabla es el de implementación; el porqué está en `docs/backlog.md`. **Antes de H0010 se está
haciendo un rediseño de UX/UI en 4 pasos** (pasos 1 a 3 hechos): plan en `docs/backlog.md` §"Rediseño de UX/UI".

## Usuarios demo (solo Development)

- Coordinador: `coordinador@torneo.test` · `Coordinador123!`
- Profesor: `profesor@torneo.test` · `Profesor123!` (escuela: **Escuela Central**)

Los crea `Infrastructure/Persistence/DbSeeder.cs`, que verifica por email uno por uno y corre solo en
Development (las contraseñas están en el repo). Las migraciones se aplican en todos los entornos.

## Comandos

```bash
docker-compose up -d                 # PostgreSQL (+ redis, minio)
cd backend && dotnet run --project TorneoDeportivo.API     # API en :5000
cd backend && dotnet test
cd frontend && npm run dev           # :5173
cd frontend && npm run build && npm run lint
```

⚠️ Con la API corriendo bajo el debugger, `dotnet build` falla con **MSB3021/MSB3027** (archivo bloqueado).
No son errores de código; los reales se ven con `dotnet build 2>&1 | grep ": error CS"`.

## Reglas

1. **Siempre compilar después de escribir código** (backend y/o frontend según lo tocado) y corregir hasta
   que no haya errores. Correr los tests si se tocó lógica.
2. Validar siempre en el backend (FluentValidation), aunque el frontend también valide.
3. EF solo dentro de los repositorios; nunca SQL directo fuera de ellos.
4. El server state vive en TanStack Query, nunca duplicado en Zustand o `useState`.
5. Todo endpoint nuevo lleva test de su handler. (Los de integración son deuda: falta montar `App.Fixture`.)
6. Las migraciones aplicadas en producción son inmutables.
7. Las llaves son de eliminación directa. El algoritmo es el core: skill `algoritmo-llaves` antes de tocarlo.
8. **Al terminar una historia:** generar el PDF de decisiones (`/documentar-historia`) y, si cambió una
   decisión vigente, actualizar este archivo y la skill afectada.

## Convenciones

- Backend: Clean Architecture (Domain / Application / Infrastructure / API), rutas `/api/v1/{entidad}`,
  DTOs con sufijo `Request` / `Response`, `/// <summary>` en español en todo lo público.
- BD: tablas snake_case en plural, PK `id` UUID, FK `{entidad}_id`, `created_at`/`updated_at`.
- Frontend: componentes PascalCase por dominio en `components/{entidad}/`, un hook por recurso, query keys
  centralizadas, toda llamada vía `lib/api.ts`.
- Idioma: el dominio se nombra en español (`Torneo`, `Categoria`, `GenerarLlaves`), con los sufijos
  técnicos en inglés (`Command`, `Handler`, `Repository`). Mensajes al usuario en español rioplatense (voseo).
