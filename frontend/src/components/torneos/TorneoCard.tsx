import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useEliminarTorneo } from '@/hooks/useTorneos';
import { ApiError } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import type { Torneo } from '@/types';
import { formatearFechaTorneo } from './fecha';
import { TorneoEstadoBadge } from './TorneoEstadoBadge';

export function TorneoCard({ torneo }: { torneo: Torneo }) {
  const esCoordinador = useAuthStore((state) => state.usuario?.rol === 'Coordinador');
  const esProfesor = useAuthStore((state) => state.usuario?.rol === 'Profesor');
  const puedeEditar = esCoordinador && torneo.estado !== 'Finalizado';
  const puedeEliminar = esCoordinador && torneo.estado === 'Borrador';
  const eliminar = useEliminarTorneo();

  const onEliminar = () =>
    eliminar.mutate(torneo.id, {
      onSuccess: () => toast.success(`Torneo "${torneo.nombre}" eliminado.`),
      onError: (err) => toast.error(err instanceof ApiError ? err.message : 'No se pudo eliminar el torneo.'),
    });

  return (
    <article className="flex flex-col gap-2 rounded-lg border bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-base leading-relaxed font-semibold text-left">{torneo.nombre}</h2>
        <TorneoEstadoBadge estado={torneo.estado} />
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground text-left">{formatearFechaTorneo(torneo.fecha)}</p>
      <p className="text-sm leading-relaxed text-muted-foreground text-left">{torneo.lugar}</p>
      <div className="mt-2 flex flex-wrap items-center gap-4">
        <Link
          to={`/torneos/${torneo.id}/categorias`}
          className="inline-flex min-h-11 items-center text-sm leading-relaxed font-medium text-secondary underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-3 focus-visible:outline-secondary"
        >
          Ver categorías →
        </Link>
        {esCoordinador && (
          <Link
            to={`/torneos/${torneo.id}/competidores`}
            className="inline-flex min-h-11 items-center text-sm leading-relaxed font-medium text-secondary underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-3 focus-visible:outline-secondary"
          >
            Competidores →
          </Link>
        )}
        {esProfesor && (
          <Link
            to={`/torneos/${torneo.id}/mis-alumnos`}
            className="inline-flex min-h-11 items-center text-sm leading-relaxed font-medium text-secondary underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-3 focus-visible:outline-secondary"
          >
            Mis alumnos →
          </Link>
        )}
        {puedeEditar && (
          <Link
            to={`/torneos/${torneo.id}/editar`}
            className="inline-flex min-h-11 items-center text-sm leading-relaxed font-medium text-secondary underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-3 focus-visible:outline-secondary"
          >
            Editar
          </Link>
        )}
        {puedeEliminar && (
          <ConfirmDialog
            trigger="Eliminar"
            triggerClassName="inline-flex min-h-11 items-center text-sm leading-relaxed font-medium text-muted-foreground underline-offset-4 hover:text-destructive hover:underline focus-visible:text-destructive focus-visible:outline focus-visible:outline-3 focus-visible:outline-destructive"
            title="Eliminar torneo"
            description={`¿Seguro que querés eliminar el torneo "${torneo.nombre}"? Se eliminarán también sus categorías y competidores. Esta acción no se puede deshacer.`}
            onConfirm={onEliminar}
          />
        )}
      </div>
    </article>
  );
}
