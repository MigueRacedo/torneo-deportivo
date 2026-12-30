import { useRef } from 'react';
import { useParams } from 'react-router-dom';
import { CompetidorForm } from '@/components/competidores/CompetidorForm';
import { AvisoPlanificacionCerrada } from '@/components/torneos/AvisoPlanificacionCerrada';
import { ErrorAlert } from '@/components/ui/error-alert';
import { BackLink } from '@/components/ui/text-link';
import { useCompetidores } from '@/hooks/useCompetidores';
import { useTorneo } from '@/hooks/useTorneos';
import { ApiError } from '@/lib/api';

/**
 * Página de edición de un competidor. Reutiliza el listado del torneo (cache de TanStack Query)
 * para obtener el competidor por id y precargar el formulario.
 */
export default function EditarCompetidorPage() {
  const { torneoId = '', competidorId = '' } = useParams<{ torneoId: string; competidorId: string }>();
  const {
    data: competidores,
    isLoading: cargandoListado,
    error: errorListado,
    refetch: refetchListado,
  } = useCompetidores(torneoId);
  const { data: torneo, isLoading: cargandoTorneo, error: errorTorneo, refetch: refetchTorneo } = useTorneo(torneoId);
  const isLoading = cargandoListado || cargandoTorneo;
  const error = errorListado ?? errorTorneo;
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const reintentar = () => {
    // El botón desaparece al recargar: se lleva el foco al título para no perderlo.
    tituloRef.current?.focus();
    if (errorListado) void refetchListado();
    if (errorTorneo) void refetchTorneo();
  };
  const competidor = competidores?.find((c) => c.id === competidorId);

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <BackLink to={`/torneos/${torneoId}/competidores`}>Volver a competidores</BackLink>
        <h1
          ref={tituloRef}
          tabIndex={-1}
          className="text-2xl leading-relaxed font-bold text-left focus-visible:outline-3 focus-visible:outline-ring"
        >
          Editar competidor
        </h1>
      </header>

      {isLoading && <div className="h-96 animate-pulse rounded-lg bg-muted" aria-hidden="true" />}

      {error && !(competidor && torneo) && (
        <ErrorAlert onReintentar={reintentar}>
          {error instanceof ApiError ? error.message : 'No se pudieron cargar los competidores. Intentá de nuevo.'}
        </ErrorAlert>
      )}

      {!isLoading && !error && !competidor && (
        <p className="text-sm leading-relaxed text-muted-foreground">
          No se encontró el competidor solicitado. Puede que haya sido eliminado.
        </p>
      )}

      {competidor && torneo && <AvisoPlanificacionCerrada torneo={torneo} que="los competidores" />}
      {competidor && torneo?.estado === 'Borrador' && (
        <CompetidorForm torneoId={torneoId} competidor={competidor} />
      )}
    </section>
  );
}
