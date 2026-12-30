import { useRef } from 'react';
import { useParams } from 'react-router-dom';
import { CategoriaForm } from '@/components/categorias/CategoriaForm';
import { AvisoPlanificacionCerrada } from '@/components/torneos/AvisoPlanificacionCerrada';
import { ErrorAlert } from '@/components/ui/error-alert';
import { BackLink } from '@/components/ui/text-link';
import { useCategorias } from '@/hooks/useCategorias';
import { useTorneo } from '@/hooks/useTorneos';
import { ApiError } from '@/lib/api';

/**
 * Página de edición de una categoría. Reutiliza el listado del torneo (cache de TanStack Query)
 * para obtener la categoría por id y precargar el formulario.
 */
export default function EditarCategoriaPage() {
  const { torneoId = '', categoriaId = '' } = useParams<{ torneoId: string; categoriaId: string }>();
  const {
    data: categorias,
    isLoading: cargandoListado,
    error: errorListado,
    refetch: refetchListado,
  } = useCategorias(torneoId);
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
  const categoria = categorias?.find((c) => c.id === categoriaId);

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <BackLink to={`/torneos/${torneoId}/categorias`}>Volver a categorías</BackLink>
        <h1
          ref={tituloRef}
          tabIndex={-1}
          className="text-2xl leading-relaxed font-bold text-left focus-visible:outline-3 focus-visible:outline-ring"
        >
          Editar categoría
        </h1>
      </header>

      {isLoading && <div className="h-96 animate-pulse rounded-lg bg-muted" aria-hidden="true" />}

      {error && !(categoria && torneo) && (
        <ErrorAlert onReintentar={reintentar}>
          {error instanceof ApiError ? error.message : 'No se pudieron cargar las categorías. Intentá de nuevo.'}
        </ErrorAlert>
      )}

      {!isLoading && !error && !categoria && (
        <p className="text-sm leading-relaxed text-muted-foreground">
          No se encontró la categoría solicitada. Puede que haya sido eliminada.
        </p>
      )}

      {categoria && torneo && <AvisoPlanificacionCerrada torneo={torneo} que="las categorías" />}
      {categoria && torneo?.estado === 'Borrador' &&
        (categoria.llavesGeneradas ? (
          <p className="rounded-lg border bg-card p-4 text-sm leading-relaxed text-left">
            Esta categoría ya tiene sus llaves generadas, así que no se puede editar.
          </p>
        ) : (
          <CategoriaForm torneoId={torneoId} categoria={categoria} />
        ))}
    </section>
  );
}
