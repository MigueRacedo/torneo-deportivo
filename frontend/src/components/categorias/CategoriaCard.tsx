import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { buttonVariants } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useEliminarCategoria } from '@/hooks/useCategorias';
import { ApiError } from '@/lib/api';
import type { Categoria } from '@/types';
import { formatearGraduacion } from './graduacion';

const SEXO_LABEL: Record<Categoria['sexo'], string> = {
  M: 'Masculino',
  F: 'Femenino',
};

// Colores de la pill de tipo: azul para Formas, ámbar para Combate
// (el rojo queda reservado a los CTAs según la guía de UX).
const TIPO_PILL: Record<Categoria['tipoCompetencia'], string> = {
  Formas: 'bg-secondary text-secondary-foreground',
  Combate: 'bg-amber-100 text-amber-900',
};

// Etiqueta de la etapa de la categoría. Nunca solo color: cada estado lleva su texto.
const ESTADO_CATEGORIA_LABEL: Record<Categoria['estado'], string> = {
  SinLlaves: 'Llaves sin generar',
  LlavesGeneradas: '✓ Llaves generadas',
  EnCurso: '● En curso',
  Finalizada: '✓ Finalizada — hay campeón',
};

/** Texto de un rango numérico abierto (edad/peso): "Hasta X", "X en adelante", "A–B" o null. */
function textoRango(min: number | null | undefined, max: number | null | undefined, unidad: string): string | null {
  const tieneMin = min != null;
  const tieneMax = max != null;
  if (!tieneMin && !tieneMax) return null;
  if (!tieneMin) return `Hasta ${max} ${unidad}`;
  if (!tieneMax) return `${min} ${unidad} en adelante`;
  return `${min}–${max} ${unidad}`;
}

/** Rango de graduación: si mínimo y máximo coinciden, muestra una sola. */
function textoGraduacion(min: string, max: string): string {
  const desde = formatearGraduacion(min);
  const hasta = formatearGraduacion(max);
  return desde === hasta ? desde : `${desde} a ${hasta}`;
}

/** Card de una categoría. `puedeGestionar`: Coordinador con el torneo en Borrador; si no, el backend da 409. */
export function CategoriaCard({
  categoria,
  puedeGestionar,
  onEliminada,
}: {
  categoria: Categoria;
  puedeGestionar: boolean;
  onEliminada: () => void;
}) {
  const eliminar = useEliminarCategoria(categoria.torneoId);
  const edad = textoRango(categoria.rangoEdadMin, categoria.rangoEdadMax, 'años') ?? 'Todas las edades';
  const peso = textoRango(categoria.rangoPesoMin, categoria.rangoPesoMax, 'kg');
  const total = categoria.totalCompetidores;

  const onEliminar = () =>
    eliminar.mutate(categoria.id, {
      onSuccess: () => {
        toast.success(`Categoría "${categoria.nombre}" eliminada.`);
        onEliminada();
      },
      onError: (err) => toast.error(err instanceof ApiError ? err.message : 'No se pudo eliminar la categoría.'),
    });

  return (
    <article className="flex h-full flex-col gap-2 rounded-lg border bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <h3 className="min-w-0 text-base leading-relaxed font-semibold text-left wrap-break-word">{categoria.nombre}</h3>
        <span
          className={`rounded-full px-2 py-0.5 text-xs leading-relaxed font-medium ${TIPO_PILL[categoria.tipoCompetencia]}`}
        >
          {categoria.tipoCompetencia}
        </span>
      </div>

      <dl className="grid grid-cols-1 gap-1 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
        <div className="flex gap-2">
          <dt className="font-medium text-foreground">Sexo:</dt>
          <dd>{SEXO_LABEL[categoria.sexo]}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="font-medium text-foreground">Edad:</dt>
          <dd>{edad}</dd>
        </div>
        {peso && (
          <div className="flex gap-2">
            <dt className="font-medium text-foreground">Peso:</dt>
            <dd>{peso}</dd>
          </div>
        )}
        <div className="flex gap-2">
          <dt className="font-medium text-foreground">Graduación:</dt>
          <dd>{textoGraduacion(categoria.rangoGraduacionMin, categoria.rangoGraduacionMax)}</dd>
        </div>
        {/* Solo el listado calcula el total; en otras respuestas llega undefined y la fila se omite. */}
        {total != null && (
          <div className="flex gap-2">
            <dt className="font-medium text-foreground">Competidores:</dt>
            <dd>{total === 0 ? 'Ninguno todavía' : `${total} inscripto${total === 1 ? '' : 's'}`}</dd>
          </div>
        )}
      </dl>

      {/* El estado de las llaves se dice con texto, no solo con la presencia del enlace:
          sin esto, un Profesor no distingue "no hay llaves" de "no tengo permiso para verlas". */}
      <p className="text-sm leading-relaxed text-muted-foreground text-left">
        {ESTADO_CATEGORIA_LABEL[categoria.estado]}
      </p>

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-2 empty:hidden">
        {categoria.llavesGeneradas && (
          <Link
            to={`/torneos/${categoria.torneoId}/categorias/${categoria.id}/llaves`}
            className={buttonVariants({ variant: 'secondary' })}
          >
            Ver llaves<span className="sr-only"> de {categoria.nombre}</span>
          </Link>
        )}
        {/* Con llaves generadas, la categoría queda bloqueada para edición/eliminación. */}
        {puedeGestionar && !categoria.llavesGeneradas && (
          <>
            <Link
              to={`/torneos/${categoria.torneoId}/categorias/${categoria.id}/editar`}
              className={buttonVariants({ variant: 'ghost' })}
            >
              Editar<span className="sr-only"> {categoria.nombre}</span>
            </Link>
            <div className="ml-auto">
              <ConfirmDialog
                trigger={
                  <>
                    Eliminar<span className="sr-only"> {categoria.nombre}</span>
                  </>
                }
                title="Eliminar categoría"
                description={`¿Seguro que querés eliminar la categoría "${categoria.nombre}"? Los competidores que tuviera asignados quedarán sin categoría. Esta acción no se puede deshacer.`}
                onConfirm={onEliminar}
              />
            </div>
          </>
        )}
      </div>
    </article>
  );
}
