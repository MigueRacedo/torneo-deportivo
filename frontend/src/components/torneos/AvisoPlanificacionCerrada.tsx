import type { Torneo } from '@/types';

/**
 * Explica por qué no se puede cargar, editar ni eliminar cuando el torneo ya no está en Borrador (H0009).
 * Reemplaza a las acciones que el backend rechazaría con 409. En Borrador no muestra nada.
 */
export function AvisoPlanificacionCerrada({ torneo, que }: { torneo: Torneo; que: string }) {
  if (torneo.estado === 'Borrador') return null;

  return (
    <p className="rounded-lg border bg-card p-4 text-sm leading-relaxed text-left">
      El torneo está <strong className="font-semibold">{torneo.estado}</strong>: {que} ya no se pueden cargar,
      editar ni eliminar.
      {torneo.estado === 'Activo' &&
        ' Si todavía no registraste ganadores, podés usar “Volver a planificación” en la página del torneo.'}
    </p>
  );
}
