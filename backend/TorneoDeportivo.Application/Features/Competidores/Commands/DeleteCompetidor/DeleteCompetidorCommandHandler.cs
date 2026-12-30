using MediatR;
using TorneoDeportivo.Application.Common.Exceptions;
using TorneoDeportivo.Domain.Entities;
using TorneoDeportivo.Domain.Enums;
using TorneoDeportivo.Domain.Interfaces;

namespace TorneoDeportivo.Application.Features.Competidores.Commands.DeleteCompetidor;

/// <summary>
/// Handler CQRS que elimina un competidor: valida que exista y pertenezca al torneo indicado, y solo lo permite
/// con el torneo en Borrador y si el competidor todavía no está en una llave.
/// </summary>
public class DeleteCompetidorCommandHandler(
    ICompetidorRepository competidorRepo,
    ITorneoRepository torneoRepo,
    ILlaveCompetenciaRepository llaveRepo) : IRequestHandler<DeleteCompetidorCommand>
{
    /// <summary>
    /// Busca el competidor (404 si no existe o no pertenece al torneo de la ruta), rechaza la eliminación si el
    /// torneo no está en Borrador o si el competidor ya está en una llave (409) y borra el registro.
    /// </summary>
    public async Task Handle(DeleteCompetidorCommand request, CancellationToken ct)
    {
        var competidor = await competidorRepo.GetByIdAsync(request.Id, ct);
        if (competidor is null || competidor.TorneoId != request.TorneoId)
            throw new NotFoundException(nameof(Competidor), request.Id);

        var torneo = await torneoRepo.GetByIdAsync(competidor.TorneoId, ct);
        if (torneo is null || torneo.Estado != EstadoTorneo.Borrador)
            throw new ConflictException("No se pueden eliminar competidores de un torneo que ya arrancó. Solo se puede en Borrador.");

        // La FK de las llaves es Restrict: sin este guard, la base rechaza el borrado y sale como error 500.
        if (await llaveRepo.ExisteConCompetidorAsync(competidor.Id, ct))
            throw new ConflictException("No se puede eliminar a este competidor porque ya está en las llaves de su categoría.");

        await competidorRepo.DeleteAsync(competidor, ct);
    }
}
