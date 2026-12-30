# Backend — .NET 10 Web API (FastEndpoints)

> Aplica dentro de `/backend` y complementa al CLAUDE.md raíz. Plantillas de endpoint, handler, mapeo y
> tests: skill **`patrones-backend`**. Esquema y migraciones: skill **`esquema-bd`**.

## Estructura

```
TorneoDeportivo.Domain/          Entities/ · Enums/ · Interfaces/ (contratos de repositorio)
TorneoDeportivo.Application/     Features/{Entidad}/{Commands|Queries}/{Op}/ · {Entidad}Response · *ValidationRules
                                 Common/{Exceptions, Behaviors (ValidationBehavior), Interfaces}
TorneoDeportivo.Infrastructure/  Persistence/{Configurations, Repositories, Migrations, DbSeeder, TorneoDbContext}
                                 Services/ (JWT, PasswordHasher) · DependencyInjection.cs
TorneoDeportivo.API/             Endpoints/{Entidad}/ · Hubs/BracketHub · Middleware/ · Services/SignalRBracketNotifier
TorneoDeportivo.Application.Tests/  xUnit + NSubstitute, un archivo por handler
```

## Reglas no negociables

1. **Un endpoint no tiene lógica**: traduce el Request a Command/Query y lo despacha con MediatR.
2. **Los guards viven en el handler**: recurso inexistente o de otro torneo → `NotFoundException` (404,
   nunca 403); estado incorrecto → `ConflictException` (409) con un mensaje que diga qué hacer.
3. **Todo `Roles(...)` explícito** en `Configure()`, según la tabla de abajo.
4. **Validación en las dos capas** con las reglas compartidas (`I{Entidad}Data` + `Add{Entidad}Rules()`),
   nunca duplicadas.
5. **POST/PUT sin body → `EndpointWithoutRequest`** + `Route<Guid>(...)`. Con un DTO, FastEndpoints responde
   **415** porque el cliente no manda `Content-Type` sin cuerpo.
6. **La identidad sale del token** (`ClaimTypes.NameIdentifier`, que es el `sub` remapeado), nunca de la
   ruta ni del body. Ver `GetMisCompetidoresEndpoint`. Se descartó `…/competidores/escuela/{escuela}`
   porque cualquier Profesor habría podido leer responsable y teléfono de menores ajenos.
7. **`/// <summary>` en español** en toda clase, interfaz, enum y método público nuevo (en records y
   entidades alcanza con el de la declaración).
8. Varias entidades modificadas en una operación → **un solo `SaveChanges`**.
9. `CancellationToken ct` en todo método async, propagado hasta EF.

## Endpoints

| Método | Ruta | Rol |
|---|---|---|
| POST | `/api/v1/auth/login` | Anónimo |
| GET | `/api/v1/torneos` · `/api/v1/torneos/{id}` | Todos |
| POST | `/api/v1/torneos` | Coordinador |
| PUT | `/api/v1/torneos/{id}` | Coordinador |
| PUT | `/api/v1/torneos/{id}/estado` — transición del ciclo de vida (H0009) | Coordinador |
| DELETE | `/api/v1/torneos/{id}` | Coordinador |
| GET | `/api/v1/torneos/{torneoId}/categorias` | Todos |
| POST · PUT · DELETE | `/api/v1/torneos/{torneoId}/categorias[/{id}]` | Coordinador |
| GET | `/api/v1/torneos/{torneoId}/competidores` | **Coordinador** |
| GET | `/api/v1/torneos/{torneoId}/competidores/mis-alumnos` (H0007) | Profesor |
| POST · PUT · DELETE | `/api/v1/torneos/{torneoId}/competidores[/{id}]` | Coordinador |
| POST | `/api/v1/torneos/{torneoId}/llaves/generar` (sin body) | Coordinador |
| GET | `/api/v1/torneos/{torneoId}/llaves/{categoriaId}` | Todos |
| PUT | `/api/v1/torneos/{torneoId}/llaves/{id}/ganador` | Coordinador |

"Todos" = Coordinador, Profesor y Director. Planificados: `DELETE …/llaves/{categoriaId}` (H0010) y
`GET …/reporte/pdf` para el Director (H0008, no existe `Endpoints/Reportes/`).

## Guards de estado

| Operación | Exige |
|---|---|
| Crear/editar/eliminar categoría o competidor | Torneo en **Borrador** |
| Editar/eliminar categoría | Además, **sin llaves generadas** |
| Eliminar competidor | Además, que **no esté en una llave** (la FK es `Restrict`) |
| Generar llaves | Torneo en **Borrador** |
| Registrar ganador | Torneo **Activo** + reglas del match (skill `algoritmo-llaves`) |
| Eliminar torneo | **Borrador** |
| Editar torneo | **No Finalizado** |
| Cambiar estado | Reglas de transición del CLAUDE.md raíz |

Todos verifican además que el recurso pertenezca al torneo de la ruta (→ 404).

## Contrato de errores (lo consume `extraerMensajeError` del frontend)

| Origen | Status | Cuerpo |
|---|---|---|
| `Validator<T>` de FastEndpoints o binding | 400 | `{ statusCode, message: "One or more errors occurred!", errors: { campo: ["msg"] } }` |
| `ValidationException` del pipeline MediatR | 400 | `{ message, errors: [{ field, message }] }` |
| `NotFound` / `Conflict` / `Unauthorized` | 404 / 409 / 401 | `{ message }` |
| Rol incorrecto | 403 | **cuerpo vacío** |
| No controlada | 500 | `{ message }` genérico |

- El detalle de un 400 está en `errors`, **no** en `message`.
- ⚠️ Un GET/DELETE con `Content-Type: application/json` y sin body dispara el 400 de serialización
  ("The input does not contain any JSON tokens"). Solo mandar `Content-Type` cuando hay body.

## Tests

- `dotnet test` desde `/backend`. Nombre: `{Metodo}_{Escenario}_{ResultadoEsperado}`.
- Por handler: happy path, 404 (inexistente y de otro torneo), cada 409, y que en los errores no se
  ejecute el efecto.
- ⚠️ **No hay tests de integración**: binding, roles y claims se prueban por curl.

```bash
TOKEN=$(curl -s -X POST http://localhost:5000/api/v1/auth/login -H "Content-Type: application/json" \
  -d '{"email":"coordinador@torneo.test","password":"Coordinador123!"}' | sed -E 's/.*"token":"([^"]+)".*/\1/')
curl -s http://localhost:5000/api/v1/torneos -H "Authorization: Bearer $TOKEN"   # en GET, sin Content-Type
```
