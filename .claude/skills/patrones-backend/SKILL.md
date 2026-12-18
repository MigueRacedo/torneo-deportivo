---
name: patrones-backend
description: Receta y plantillas del backend .NET 10 tal como está escrito hoy en el proyecto - endpoint FastEndpoints, Request y Validator, Command o Query con su Handler (MediatR), guards 404/409, mapeo con Mapster, tests con xUnit + NSubstitute, endpoint sin body, identidad del usuario desde el token. Usar al crear o modificar endpoints, casos de uso o tests del backend.
---

# Patrones del backend

Las plantillas salen de código real del proyecto. Ante la duda, **copiar el estilo del vecino más
parecido** en vez de esta página: `DeleteCategoria*` (escritura con guards), `UpdateCategoria*` (escritura
con body), `GetMisCompetidores*` (identidad del usuario), `GenerarLlavesEndpoint` (POST sin body).

## Receta: una operación nueva = una rebanada vertical

| # | Archivo | Capa |
|---|---|---|
| 1 | `Domain/Entities/X.cs` + `Infrastructure/Persistence/Configurations/XConfiguration.cs` (si hay entidad nueva) | Domain / Infra |
| 2 | Migración (skill `esquema-bd`) | Infra |
| 3 | `Application/Features/{Entidad}/Commands/{Op}/{Op}Command.cs` · `…Handler.cs` · `…Validator.cs` | Application |
| 4 | `Application/Features/{Entidad}/{Entidad}Response.cs` (si cambia la salida) | Application |
| 5 | `API/Endpoints/{Entidad}/{Op}Endpoint.cs` · `{Op}Request.cs` · `{Op}RequestValidator.cs` | API |
| 6 | `TorneoDeportivo.Application.Tests/Features/{Entidad}/{Op}CommandHandlerTests.cs` | Tests |
| 7 | Fila en la tabla de endpoints de `backend/CLAUDE.md` | Doc |

Las queries van en `Features/{Entidad}/Queries/{Op}/`. Toda clase y método público nuevo lleva su
`/// <summary>` en español.

## Endpoint (API) — sin lógica, solo traduce y despacha

```csharp
/// <summary>Endpoint que elimina una categoría de un torneo. Solo rol Coordinador.</summary>
public class DeleteCategoriaEndpoint(ISender sender) : Endpoint<DeleteCategoriaRequest>
{
    public override void Configure()
    {
        Delete("/api/v1/torneos/{torneoId}/categorias/{id}");
        Roles("Coordinador");                      // según la tabla de roles del CLAUDE.md raíz
    }

    public override async Task HandleAsync(DeleteCategoriaRequest req, CancellationToken ct)
    {
        await sender.Send(new DeleteCategoriaCommand(req.Id, req.TorneoId), ct);
        await Send.NoContentAsync(ct);             // Send.OkAsync(result, ct) si devuelve datos
    }
}

/// <summary>Parámetros de ruta para eliminar una categoría.</summary>
public record DeleteCategoriaRequest(Guid TorneoId, Guid Id);   // FastEndpoints bindea ruta + body por nombre
```

- **Constructor primario** (`(ISender sender)`), no campo `_sender`.
- **POST/PUT sin body → `EndpointWithoutRequest`** y `Route<Guid>("torneoId")`. Con un DTO, FastEndpoints
  intenta deserializar un body que no existe y responde **415**.

## Validación — reglas compartidas, no duplicadas

El Request (API) y el Command (Application) validan lo mismo. Ambos implementan `I{Entidad}Data` y cada
validator llama a la extensión:

```csharp
public class UpdateCategoriaRequestValidator : Validator<UpdateCategoriaRequest>        // FastEndpoints
{ public UpdateCategoriaRequestValidator() { this.AddCategoriaRules(); } }

public class UpdateCategoriaCommandValidator : AbstractValidator<UpdateCategoriaCommand> // MediatR pipeline
{
    public UpdateCategoriaCommandValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
        RuleFor(x => x.TorneoId).NotEmpty();
        this.AddCategoriaRules();
    }
}
```

Existentes: `ICategoriaData` + `CategoriaValidationRules.AddCategoriaRules()`,
`ICompetidorData` + `CompetidorValidationRules.AddCompetidorRules()`.

## Handler — el orden de los guards importa

```csharp
public class DeleteCategoriaCommandHandler(
    ICategoriaRepository categoriaRepo,
    ITorneoRepository torneoRepo) : IRequestHandler<DeleteCategoriaCommand>
{
    public async Task Handle(DeleteCategoriaCommand request, CancellationToken ct)
    {
        // 1. Existe Y pertenece al torneo de la ruta → si no, 404 (nunca 403: no filtrar existencia)
        var categoria = await categoriaRepo.GetByIdAsync(request.Id, ct);
        if (categoria is null || categoria.TorneoId != request.TorneoId)
            throw new NotFoundException(nameof(Categoria), request.Id);

        // 2. Guards de estado → 409 con mensaje que diga qué pasa y qué hacer
        if (categoria.LlavesGeneradas)
            throw new ConflictException("No se puede eliminar una categoría con llaves generadas.");

        var torneo = await torneoRepo.GetByIdAsync(categoria.TorneoId, ct);
        if (torneo is null || torneo.Estado != EstadoTorneo.Borrador)
            throw new ConflictException("No se pueden eliminar las categorías de un torneo que ya arrancó. Solo se puede en Borrador.");

        // 3. Efecto
        await categoriaRepo.DeleteAsync(categoria, ct);
    }
}
```

- Excepciones tipadas de `Application/Common/Exceptions/` → `ExceptionHandlingMiddleware` las traduce:
  `NotFoundException` 404, `ConflictException` 409, `UnauthorizedException` 401, `ValidationException` 400.
- Los guards viven en el **handler**, nunca en el endpoint.
- Si una operación modifica varias entidades, persistirlas en **un solo `SaveChanges`** (ej.
  `UpdateRangeAsync` en `RegistrarGanador`).
- EF solo dentro de los repositorios de `Infrastructure/Persistence/Repositories/`. Application solo ve
  las interfaces de `Domain/Interfaces/`.

## Mapeo (Mapster)

- Directo por convención: `torneo.Adapt<TorneoResponse>()`.
- Con campos calculados: método de extensión `ToResponse` en `{Entidad}Mapping.cs`, con `Adapt` + `with`:

```csharp
public static CompetidorResponse ToResponse(this Competidor c, string? categoriaNombre = null) =>
    c.Adapt<CompetidorResponse>() with
    {
        NombreCompleto = $"{c.Nombre} {c.Apellido}",
        CategoriaNombre = categoriaNombre ?? c.Categoria?.Nombre,
    };
```

- Los enums salen como **string** en los Response (`string Estado`), no como número.
- Un campo que solo algunas consultas calculan va **nullable** (`int? TotalCompetidores = null`): `null`
  significa "no calculado", distinto de `0`.

## Identidad del usuario autenticado

El id sale del **token**, nunca de la ruta o el body:

```csharp
var sub = User.FindFirst(ClaimTypes.NameIdentifier)?.Value      // MapInboundClaims remapea "sub"
          ?? User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
if (!Guid.TryParse(sub, out var usuarioId)) { await Send.UnauthorizedAsync(ct); return; }
```

El endpoint pasa `usuarioId` a la query y el **handler** resuelve los datos del usuario contra el
repositorio (así el dato está fresco y Application no toca `HttpContext`). **Nunca aceptar del cliente
un dato que identifique al dueño de los registros** (escuela, id de usuario).

## Tests (xUnit + NSubstitute)

Nombre: `{Metodo}_{Escenario}_{ResultadoEsperado}`. Mínimo por handler: happy path, 404 (inexistente
**y** de otro torneo), cada 409, y que en los caminos de error **no** se llame al efecto.

```csharp
[Fact]
public async Task Handle_CategoriaDeOtroTorneo_LanzaNotFoundException()
{
    var id = Guid.NewGuid();
    var cat = Substitute.For<ICategoriaRepository>();
    cat.GetByIdAsync(id, Arg.Any<CancellationToken>()).Returns(CategoriaExistente(id, Guid.NewGuid()));
    var handler = new DeleteCategoriaCommandHandler(cat, Substitute.For<ITorneoRepository>());

    await Assert.ThrowsAsync<NotFoundException>(
        () => handler.Handle(new DeleteCategoriaCommand(id, Guid.NewGuid()), CancellationToken.None));
    await cat.DidNotReceive().DeleteAsync(Arg.Any<Categoria>(), Arg.Any<CancellationToken>());
}
```

⚠️ **No hay tests de integración de endpoints** (deuda en `docs/backlog.md`). Los tests de handler no
detectan errores de binding, roles o claims: probar esos casos por curl (`backend/CLAUDE.md`).

## Piezas que existen pero no tienen plantilla acá

- **SignalR:** `IBracketNotifier` (Application) ← `SignalRBracketNotifier` (API) → `BracketHub`.
  Para un evento nuevo, extender esa interfaz; no inyectar `IHubContext` en Application.
- **QuestPDF (H0008):** paquete ya referenciado en Infrastructure y licencia Community configurada en
  `Infrastructure/DependencyInjection.cs`. El servicio de reporte va en `Infrastructure/Services/` detrás
  de una interfaz de Application.
- **MinIO:** cliente configurado (`MinioOptions`), sin uso todavía.
