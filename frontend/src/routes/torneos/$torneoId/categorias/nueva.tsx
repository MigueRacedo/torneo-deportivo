import { useRef } from 'react';
import { useParams } from 'react-router-dom';
import { CategoriaForm } from '@/components/categorias/CategoriaForm';
import { AvisoPlanificacionCerrada } from '@/components/torneos/AvisoPlanificacionCerrada';
import { ErrorAlert } from '@/components/ui/error-alert';
import { BackLink } from '@/components/ui/text-link';
import { useTorneo } from '@/hooks/useTorneos';
import { ApiError } from '@/lib/api';

/** Alta de una categoría. Tras crear, el formulario queda en blanco para cargar la siguiente. */
export default function NuevaCategoriaPage() {
  const { torneoId = '' } = useParams<{ torneoId: string }>();
  const { data: torneo, isLoading, error, refetch } = useTorneo(torneoId);
  const tituloRef = useRef<HTMLHeadingElement>(null);

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <BackLink to={`/torneos/${torneoId}/categorias`}>Volver a categorías</BackLink>
        <h1
          ref={tituloRef}
          tabIndex={-1}
          className="text-2xl leading-relaxed font-bold text-left focus-visible:outline-3 focus-visible:outline-ring"
        >
          Nueva categoría
        </h1>
        {torneo && (
          <p className="text-sm leading-relaxed text-muted-foreground text-left">{torneo.nombre}</p>
        )}
      </header>

      {isLoading && <div className="h-96 animate-pulse rounded-lg bg-muted" aria-hidden="true" />}

      {error && !torneo && (
        <ErrorAlert
          onReintentar={() => {
            // El botón desaparece al recargar: se lleva el foco al título para no perderlo.
            tituloRef.current?.focus();
            void refetch();
          }}
        >
          {error instanceof ApiError ? error.message : 'No se pudo cargar el torneo. Intentá de nuevo.'}
        </ErrorAlert>
      )}

      {torneo && <AvisoPlanificacionCerrada torneo={torneo} que="las categorías" />}
      {torneo?.estado === 'Borrador' && <CategoriaForm torneoId={torneoId} />}
    </section>
  );
}
