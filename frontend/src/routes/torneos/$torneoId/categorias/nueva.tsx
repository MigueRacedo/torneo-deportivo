import { useParams } from 'react-router-dom';
import { CategoriaForm } from '@/components/categorias/CategoriaForm';
import { AvisoPlanificacionCerrada } from '@/components/torneos/AvisoPlanificacionCerrada';
import { Button } from '@/components/ui/button';
import { BackLink } from '@/components/ui/text-link';
import { useTorneo } from '@/hooks/useTorneos';
import { ApiError } from '@/lib/api';

/** Alta de una categoría. Tras crear, el formulario queda en blanco para cargar la siguiente. */
export default function NuevaCategoriaPage() {
  const { torneoId = '' } = useParams<{ torneoId: string }>();
  const { data: torneo, isLoading, error, refetch } = useTorneo(torneoId);

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <BackLink to={`/torneos/${torneoId}/categorias`}>Volver a categorías</BackLink>
        <h1 className="text-2xl leading-relaxed font-bold text-left">Nueva categoría</h1>
        {torneo && (
          <p className="text-sm leading-relaxed text-muted-foreground text-left">{torneo.nombre}</p>
        )}
      </header>

      {isLoading && <div className="h-96 animate-pulse rounded-lg bg-muted" aria-hidden="true" />}

      {error && !torneo && (
        <div className="flex flex-col items-start gap-4">
          <p
            role="alert"
            className="w-full rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm leading-relaxed text-destructive"
          >
            {error instanceof ApiError ? error.message : 'No se pudo cargar el torneo. Intentá de nuevo.'}
          </p>
          <Button variant="outline" onClick={() => void refetch()}>
            Reintentar
          </Button>
        </div>
      )}

      {torneo && <AvisoPlanificacionCerrada torneo={torneo} que="las categorías" />}
      {torneo?.estado === 'Borrador' && <CategoriaForm torneoId={torneoId} />}
    </section>
  );
}
