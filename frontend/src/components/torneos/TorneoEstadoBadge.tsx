import type { TorneoEstado } from '@/types';

const ESTADO_CLASES: Record<TorneoEstado, string> = {
  Borrador: 'bg-muted text-muted-foreground',
  Activo: 'bg-secondary text-secondary-foreground',
  Finalizado: 'bg-accent text-accent-foreground',
};

/** Etiqueta con la etapa del torneo (H0009). El estado se lee en el texto; el color solo acompaña. */
export function TorneoEstadoBadge({ estado }: { estado: TorneoEstado }) {
  return (
    <span
      className={`shrink-0 rounded-full px-2 py-0.5 text-xs leading-relaxed font-medium ${ESTADO_CLASES[estado]}`}
    >
      <span className="sr-only">Estado: </span>
      {estado}
    </span>
  );
}
