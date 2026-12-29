import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { BracketView } from '@/components/bracket/BracketView';
import { useBracket, useRegistrarGanador } from '@/hooks/useBracket';
import { useTorneo } from '@/hooks/useTorneos';
import { ApiError } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

/**
 * Panel con el bracket de una categoría: resuelve carga, error y vacío, y permite al Coordinador registrar
 * el ganador de un match mientras el torneo está Activo. No abre la conexión SignalR — de eso se encarga `useBracketLiveUpdates` en la página,
 * para no reabrir el socket cada vez que se cambia de categoría.
 */
export function BracketPanel({ torneoId, categoriaId }: { torneoId: string; categoriaId: string }) {
  const esCoordinador = useAuthStore((state) => state.usuario?.rol === 'Coordinador');
  const { data: torneo } = useTorneo(torneoId);
  // Fuera de Activo el backend responde 409: no se ofrece una acción que va a fallar.
  const puedeRegistrar = esCoordinador && torneo?.estado === 'Activo';
  const { data: bracket, isLoading, error } = useBracket(torneoId, categoriaId);
  const { mutate } = useRegistrarGanador(torneoId, categoriaId);

  // `mutate` es estable entre renders, así que el callback no cambia de identidad y el
  // useMemo del layout de React Flow no se recalcula en cada render.
  const onRegistrarGanador = useCallback(
    (llaveId: string, ganadorId: string) => {
      mutate(
        { llaveId, ganadorId },
        {
          onSuccess: (match) =>
            toast.success(`Ganador registrado: ${match.ganador?.nombreCompleto ?? ''}.`),
          onError: (err) =>
            toast.error(err instanceof ApiError ? err.message : 'No se pudo registrar el ganador.'),
        },
      );
    },
    [mutate],
  );

  if (isLoading) {
    return <div className="h-[600px] animate-pulse rounded-lg bg-muted" aria-hidden="true" />;
  }

  if (error) {
    return (
      <p
        role="alert"
        className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm leading-relaxed text-destructive"
      >
        {error instanceof ApiError ? error.message : 'No se pudo cargar el bracket. Intentá de nuevo.'}
      </p>
    );
  }

  if (!bracket || bracket.rounds.length === 0) {
    return (
      <p className="rounded-lg border bg-card p-4 text-sm leading-relaxed text-muted-foreground">
        Esta categoría todavía no tiene llaves generadas.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {esCoordinador && torneo?.estado === 'Borrador' && (
        <p className="text-sm leading-relaxed text-muted-foreground text-left">
          El torneo está en Borrador. Para registrar ganadores, primero inicialo desde{' '}
          <Link
            to={`/torneos/${torneoId}/categorias`}
            className="font-medium text-secondary underline underline-offset-4 focus-visible:outline focus-visible:outline-3 focus-visible:outline-secondary"
          >
            Categorías
          </Link>
          .
        </p>
      )}
      {puedeRegistrar && (
        <p className="text-sm leading-relaxed text-muted-foreground text-left">
          Hacé clic en un competidor de un match para declararlo ganador. Te vamos a pedir confirmación.
        </p>
      )}
      <BracketView
        bracket={bracket}
        puedeRegistrar={puedeRegistrar}
        onRegistrarGanador={onRegistrarGanador}
      />
    </div>
  );
}
