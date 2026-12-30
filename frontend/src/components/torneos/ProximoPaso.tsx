import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { GenerarLlavesButton } from '@/components/bracket/GenerarLlavesButton';
import { Button, buttonVariants } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useCategorias } from '@/hooks/useCategorias';
import { useCompetidores } from '@/hooks/useCompetidores';
import { useCambiarEstadoTorneo } from '@/hooks/useTorneos';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { Torneo, TorneoEstado } from '@/types';
import { calcularProximoPaso, type AccionPaso } from './calcularProximoPaso';

const triggerDiscreto =
  'inline-flex min-h-11 items-center text-sm leading-relaxed font-medium text-muted-foreground underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-3';

/** Aviso para el diálogo de inicio: con el torneo Activo ya no se pueden generar llaves. */
function avisoSinLlaves(cantidad: number): string {
  if (cantidad === 0) return '';
  return cantidad === 1
    ? ' Hay 1 categoría sin llaves: no vas a poder generárselas después.'
    : ` Hay ${cantidad} categorías sin llaves: no vas a poder generárselas después.`;
}

/**
 * Barra con el próximo paso del torneo: una frase, un solo botón rojo y las acciones secundarias. Se monta
 * solo para el Coordinador (usa el listado de competidores, que es exclusivo de ese rol). Qué se muestra en
 * cada situación lo decide `calcularProximoPaso`.
 */
export function ProximoPaso({ torneo }: { torneo: Torneo }) {
  const { pathname } = useLocation();
  const enBorrador = torneo.estado === 'Borrador';
  const { data: categorias, error: errorCategorias, refetch } = useCategorias(torneo.id);
  const { data: competidores, isLoading: cargandoCompetidores } = useCompetidores(torneo.id, {
    enabled: enBorrador,
  });
  const { mutate, isPending } = useCambiarEstadoTorneo(torneo.id);

  // Al cambiar de etapa desaparece el botón que abrió el diálogo y el foco se pierde: se lleva al título de la
  // barra. Si el foco está en otro lado (el cambio lo hizo otro usuario), no se toca.
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const estadoAnterior = useRef(torneo.estado);
  useEffect(() => {
    if (estadoAnterior.current === torneo.estado) return;
    estadoAnterior.current = torneo.estado;
    if (!document.activeElement || document.activeElement === document.body) tituloRef.current?.focus();
  }, [torneo.estado]);

  if (errorCategorias && !categorias) {
    return (
      <div className="flex flex-col items-start gap-2 rounded-lg border bg-card p-4">
        <p role="alert" className="text-sm leading-relaxed text-destructive">
          No se pudieron cargar las categorías, así que no podemos indicarte el próximo paso.
        </p>
        <Button variant="outline" onClick={() => void refetch()}>
          Reintentar
        </Button>
      </div>
    );
  }

  const paso =
    categorias && !cargandoCompetidores
      ? calcularProximoPaso(torneo.estado, categorias, competidores?.length)
      : null;
  const sinLlaves = (categorias ?? []).filter((c) => !c.llavesGeneradas).length;
  const base = `/torneos/${torneo.id}`;

  const cambiar = (estado: TorneoEstado, forzar = false) =>
    mutate(
      { estado, forzar },
      {
        onSuccess: (t) => toast.success(`El torneo pasó a ${t.estado}.`),
        onError: (err) =>
          toast.error(err instanceof ApiError ? err.message : 'No se pudo cambiar el estado del torneo.'),
      },
    );

  const renderAccion = (accion: AccionPaso, esPrincipal: boolean) => {
    const variante = esPrincipal ? 'default' : 'outline';

    switch (accion) {
      case 'nuevaCategoria':
        // En su propia pestaña, el botón de alta ya está junto al título del listado.
        return pathname === `${base}/categorias` ? null : (
          <Link key={accion} to={`${base}/categorias/nueva`} className={cn(buttonVariants({ variant: variante }), 'px-6')}>
            Nueva categoría
          </Link>
        );
      case 'cargarCompetidores':
        return pathname === `${base}/competidores` ? null : (
          <Link
            key={accion}
            to={`${base}/competidores/nuevo`}
            className={cn(buttonVariants({ variant: variante }), 'px-6')}
          >
            Cargar competidores
          </Link>
        );
      case 'verLlaves':
        return pathname === `${base}/llaves` ? null : (
          <Link key={accion} to={`${base}/llaves`} className={cn(buttonVariants({ variant: 'secondary' }), 'px-6')}>
            Ver llaves
          </Link>
        );
      case 'generarLlaves':
        return <GenerarLlavesButton key={accion} torneoId={torneo.id} variant={variante} />;
      case 'iniciar':
        return (
          <ConfirmDialog
            key={accion}
            trigger={isPending ? 'Iniciando…' : 'Iniciar torneo'}
            disabled={isPending}
            triggerClassName={cn(buttonVariants(), 'px-6')}
            title="Iniciar torneo"
            description={`El torneo pasa a competencia: vas a poder registrar ganadores, pero se bloquean las categorías, los competidores y las llaves.${avisoSinLlaves(sinLlaves)}`}
            confirmLabel="Iniciar torneo"
            confirmVariant="default"
            onConfirm={() => cambiar('Activo')}
          />
        );
      case 'finalizar':
        return (
          <ConfirmDialog
            key={accion}
            trigger={isPending ? 'Finalizando…' : 'Finalizar torneo'}
            disabled={isPending}
            triggerClassName={cn(buttonVariants(), 'px-6')}
            title="Finalizar torneo"
            description="El torneo se cierra y queda solo para consulta. No se podrá registrar ningún resultado más. Esta acción no se puede deshacer."
            confirmLabel="Finalizar torneo"
            confirmVariant="default"
            onConfirm={() => cambiar('Finalizado')}
          />
        );
      case 'volverAPlanificacion':
        return (
          <ConfirmDialog
            key={accion}
            trigger="Volver a planificación"
            disabled={isPending}
            triggerClassName={cn(
              triggerDiscreto,
              'hover:text-secondary focus-visible:text-secondary focus-visible:outline-secondary',
            )}
            title="Volver a planificación"
            description="El torneo vuelve a Borrador y se desbloquean las categorías, los competidores y las llaves. Solo es posible si todavía no se registró ningún ganador."
            confirmLabel="Volver a planificación"
            confirmVariant="default"
            onConfirm={() => cambiar('Borrador')}
          />
        );
      case 'finalizarDeTodosModos':
        return (
          <ConfirmDialog
            key={accion}
            trigger="Finalizar de todos modos"
            disabled={isPending}
            triggerClassName={cn(
              triggerDiscreto,
              'hover:text-destructive focus-visible:text-destructive focus-visible:outline-destructive',
            )}
            title="Finalizar con categorías sin terminar"
            description="Cierra el torneo aunque queden categorías sin resolver. Se usa cuando una categoría no llegó a disputarse. Esta acción no se puede deshacer."
            confirmLabel="Finalizar de todos modos"
            onConfirm={() => cambiar('Finalizado', true)}
          />
        );
    }
  };

  return (
    <section aria-labelledby="proximo-paso-titulo" className="flex flex-col gap-4 rounded-lg border bg-card p-4">
      <div className="flex flex-col">
        <h2
          id="proximo-paso-titulo"
          ref={tituloRef}
          tabIndex={-1}
          className="self-start text-base leading-relaxed font-semibold text-left focus-visible:outline focus-visible:outline-3 focus-visible:outline-secondary"
        >
          {torneo.estado === 'Finalizado' ? 'Torneo finalizado' : 'Próximo paso'}
        </h2>
        {/* role="status": al generar llaves o cambiar de etapa, un lector de pantalla anuncia el paso nuevo.
            Queda montado también durante la carga; si no, el cambio no se anuncia. */}
        <p role="status" className="text-sm leading-relaxed text-muted-foreground text-left">
          {paso?.mensaje ?? 'Cargando…'}
        </p>
      </div>
      {paso ? (
        <div className="flex flex-wrap items-center gap-4 empty:hidden">
          {paso.principal && renderAccion(paso.principal, true)}
          {paso.secundarias.map((accion) => renderAccion(accion, false))}
        </div>
      ) : (
        <div className="h-11 w-48 animate-pulse rounded-lg bg-muted" aria-hidden="true" />
      )}
    </section>
  );
}
