import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { formatearGraduacion } from '@/components/categorias/graduacion';
import { buttonVariants } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorAlert } from '@/components/ui/error-alert';
import { useCategorias } from '@/hooks/useCategorias';
import { useCompetidores, useEliminarCompetidor } from '@/hooks/useCompetidores';
import { ApiError } from '@/lib/api';
import type { Competidor } from '@/types';

function CompetidorListSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-hidden="true">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-12 animate-pulse rounded-lg bg-muted" />
      ))}
    </div>
  );
}

/**
 * Tabla de competidores del torneo; maneja estados de carga, error y lista vacía. Editar y eliminar se
 * ofrecen solo si `puedeGestionar` (torneo en Borrador); eliminar, además, solo a quien no está en una llave.
 *
 * `enfocarTitulo`: al eliminar o reintentar desaparece el botón que tenía el foco, y la página lo lleva al título.
 */
export function CompetidorList({
  torneoId,
  puedeGestionar,
  enfocarTitulo,
}: {
  torneoId: string;
  puedeGestionar: boolean;
  enfocarTitulo: () => void;
}) {
  const { data: competidores, isLoading, error, refetch } = useCompetidores(torneoId);
  const { data: categorias, isLoading: cargandoCategorias } = useCategorias(torneoId);
  const eliminar = useEliminarCompetidor(torneoId);

  const onEliminar = (c: Competidor) =>
    eliminar.mutate(c.id, {
      onSuccess: () => {
        toast.success(`Competidor "${c.apellido}, ${c.nombre}" eliminado.`);
        enfocarTitulo();
      },
      onError: (err) =>
        toast.error(err instanceof ApiError ? err.message : 'No se pudo eliminar el competidor.'),
    });

  if (isLoading) return <CompetidorListSkeleton />;

  if (error && !competidores) {
    return (
      <ErrorAlert
        onReintentar={() => {
          enfocarTitulo();
          void refetch();
        }}
      >
        {error instanceof ApiError ? error.message : 'No se pudieron cargar los competidores. Intentá de nuevo.'}
      </ErrorAlert>
    );
  }

  if (!competidores || competidores.length === 0) {
    return (
      <EmptyState titulo="Todavía no hay competidores en este torneo">
        {puedeGestionar &&
          'Empezá con “Cargar competidores”. La categoría se les asigna más adelante, al generar las llaves.'}
      </EmptyState>
    );
  }

  // El backend rechaza (409) eliminar a quien ya está en una llave: no se ofrece.
  const categoriasConLlaves = new Set(categorias?.filter((c) => c.llavesGeneradas).map((c) => c.id));
  const estaEnLlave = (c: Competidor) => c.categoriaId != null && categoriasConLlaves.has(c.categoriaId);

  return (
    <div className="flex flex-col gap-4">
      {puedeGestionar && competidores.some(estaEnLlave) && (
        <p className="text-sm leading-relaxed text-muted-foreground text-left">
          Los competidores que ya están en una llave no se pueden eliminar.
        </p>
      )}
      {/* `relative` retiene el texto sr-only de los botones: sin él, ensancha toda la página en el celular.
          Enfocable para poder desplazarla con el teclado aunque no tenga botones. */}
      <div
        role="region"
        aria-label="Tabla de competidores"
        tabIndex={0}
        className="relative overflow-x-auto rounded-lg border bg-card focus-visible:outline-3 focus-visible:outline-ring"
      >
        <table className="w-full border-collapse text-left text-sm leading-relaxed">
          <thead className="bg-secondary text-secondary-foreground">
            <tr>
              <th scope="col" className="px-4 py-2 font-semibold">Competidor</th>
              <th scope="col" className="px-4 py-2 font-semibold">Categoría</th>
              <th scope="col" className="px-4 py-2 font-semibold">Sexo</th>
              <th scope="col" className="px-4 py-2 font-semibold">Edad</th>
              <th scope="col" className="px-4 py-2 font-semibold">Graduación</th>
              <th scope="col" className="px-4 py-2 font-semibold">Peso / Altura</th>
              <th scope="col" className="px-4 py-2 font-semibold">Escuela</th>
              <th scope="col" className="px-4 py-2 font-semibold">Responsable</th>
              {puedeGestionar && <th scope="col" className="px-4 py-2 font-semibold">Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {competidores.map((c) => (
              <tr key={c.id} className="border-t">
                <th scope="row" className="px-4 py-2 font-medium">
                  {c.apellido}, {c.nombre}
                </th>
                {/* Sin categoría no es un error: se asigna al generar las llaves (H0005). */}
                <td className="px-4 py-2">
                  {c.categoriaNombre ?? <span className="text-muted-foreground">Sin asignar</span>}
                </td>
                <td className="px-4 py-2">{c.sexo === 'F' ? 'Femenino' : 'Masculino'}</td>
                <td className="px-4 py-2">{c.edad}</td>
                <td className="px-4 py-2">{formatearGraduacion(c.graduacion)}</td>
                <td className="px-4 py-2 whitespace-nowrap">
                  {c.peso} kg · {c.altura} m
                </td>
                <td className="px-4 py-2">{c.escuela}</td>
                <td className="px-4 py-2">
                  {c.responsable}
                  {c.telefono ? ` · ${c.telefono}` : ''}
                </td>
                {puedeGestionar && (
                  <td className="px-2 py-2">
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/torneos/${c.torneoId}/competidores/${c.id}/editar`}
                        className={buttonVariants({ variant: 'ghost' })}
                      >
                        Editar<span className="sr-only"> a {c.nombreCompleto}</span>
                      </Link>
                      {!cargandoCategorias && !estaEnLlave(c) && (
                        <ConfirmDialog
                          trigger={
                            <>
                              Eliminar<span className="sr-only"> a {c.nombreCompleto}</span>
                            </>
                          }
                          title="Eliminar competidor"
                          description={`¿Seguro que querés eliminar a "${c.apellido}, ${c.nombre}"? Esta acción no se puede deshacer.`}
                          onConfirm={() => onEliminar(c)}
                        />
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
