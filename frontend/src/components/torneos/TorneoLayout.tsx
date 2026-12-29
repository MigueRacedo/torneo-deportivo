import { Outlet, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { BackLink } from '@/components/ui/text-link';
import { useBracketLiveUpdates } from '@/hooks/useBracket';
import { useTorneo } from '@/hooks/useTorneos';
import { ApiError } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { formatearFechaTorneo } from './fecha';
import { ProximoPaso } from './ProximoPaso';
import { TorneoEstadoBadge } from './TorneoEstadoBadge';
import { TorneoTabs } from './TorneoTabs';

/**
 * Marco común de las páginas de un torneo: encabezado (`h1`), próximo paso y pestañas. La sección activa se
 * dibuja en el `<Outlet>` y arranca en `h2`.
 *
 * Abre la única conexión SignalR de estas páginas: así la barra de próximo paso se actualiza en cualquier
 * pestaña cuando otro cliente registra un ganador.
 */
export function TorneoLayout() {
  const { torneoId = '' } = useParams<{ torneoId: string }>();
  const rol = useAuthStore((state) => state.usuario?.rol);
  const { data: torneo, isLoading, error, refetch } = useTorneo(torneoId);

  useBracketLiveUpdates(torneoId);

  // Sin el torneo no se sabe qué se puede hacer: se corta acá en vez de mostrar secciones a medias.
  if (error && !torneo) {
    return (
      <section className="flex flex-col items-start gap-4">
        <BackLink to="/torneos">Volver a torneos</BackLink>
        <h1 className="text-2xl leading-relaxed font-bold text-left">Torneo</h1>
        <p
          role="alert"
          className="w-full rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm leading-relaxed text-destructive"
        >
          {error instanceof ApiError ? error.message : 'No se pudo cargar el torneo. Intentá de nuevo.'}
        </p>
        <Button variant="outline" onClick={() => void refetch()}>
          Reintentar
        </Button>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <BackLink to="/torneos">Volver a torneos</BackLink>
        {isLoading && <div className="h-16 animate-pulse rounded-lg bg-muted" aria-hidden="true" />}
        {torneo && (
          <>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <h1 className="min-w-0 text-2xl leading-relaxed font-bold text-left wrap-break-word">{torneo.nombre}</h1>
              <TorneoEstadoBadge estado={torneo.estado} />
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground text-left">
              {formatearFechaTorneo(torneo.fecha)} · {torneo.lugar}
            </p>
          </>
        )}
      </header>

      {torneo && rol === 'Coordinador' && <ProximoPaso torneo={torneo} />}

      {rol && <TorneoTabs torneoId={torneoId} rol={rol} />}

      <Outlet />
    </div>
  );
}
