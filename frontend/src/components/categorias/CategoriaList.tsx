import { EmptyState } from '@/components/ui/empty-state';
import { ErrorAlert } from '@/components/ui/error-alert';
import { useCategorias } from '@/hooks/useCategorias';
import { ApiError } from '@/lib/api';
import { CategoriaCard } from './CategoriaCard';

function CategoriaListSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2" aria-hidden="true">
      {[1, 2].map((i) => (
        <div key={i} className="h-32 animate-pulse rounded-lg bg-muted" />
      ))}
    </div>
  );
}

/**
 * Lista las categorías del torneo; maneja estados de carga, error y lista vacía.
 *
 * `enfocarTitulo`: al eliminar o reintentar desaparece el botón que tenía el foco, y la página lo lleva al título.
 */
export function CategoriaList({
  torneoId,
  puedeGestionar,
  enfocarTitulo,
}: {
  torneoId: string;
  puedeGestionar: boolean;
  enfocarTitulo: () => void;
}) {
  const { data: categorias, isLoading, error, refetch } = useCategorias(torneoId);

  if (isLoading) return <CategoriaListSkeleton />;

  if (error && !categorias) {
    return (
      <ErrorAlert
        onReintentar={() => {
          enfocarTitulo();
          void refetch();
        }}
      >
        {error instanceof ApiError ? error.message : 'No se pudieron cargar las categorías. Intentá de nuevo.'}
      </ErrorAlert>
    );
  }

  if (!categorias || categorias.length === 0) {
    return (
      <EmptyState titulo="Todavía no hay categorías en este torneo">
        {puedeGestionar &&
          'Creá la primera con “Nueva categoría”: definís sus rangos y los competidores se ubican solos al generar las llaves.'}
      </EmptyState>
    );
  }

  return (
    <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {categorias.map((categoria) => (
        <li key={categoria.id}>
          <CategoriaCard categoria={categoria} puedeGestionar={puedeGestionar} onEliminada={enfocarTitulo} />
        </li>
      ))}
    </ul>
  );
}
