import { NavLink } from 'react-router-dom';
import type { RolUsuario } from '@/types';

/** Primera pestaña de cada rol: la lista de competidores que tiene permitido ver. El Director no ve ninguna. */
const PESTANA_COMPETIDORES: Record<RolUsuario, { ruta: string; label: string } | null> = {
  Coordinador: { ruta: 'competidores', label: 'Competidores' },
  Profesor: { ruta: 'mis-alumnos', label: 'Mis alumnos' },
  Director: null,
};

/**
 * Pestañas del torneo. Son enlaces dentro de un `<nav>` y no `role="tab"`, porque cada una es una URL propia;
 * `NavLink` marca la activa con `aria-current="page"`.
 */
export function TorneoTabs({ torneoId, rol }: { torneoId: string; rol: RolUsuario }) {
  const competidores = PESTANA_COMPETIDORES[rol];
  const pestanas = [
    ...(competidores ? [competidores] : []),
    { ruta: 'categorias', label: 'Categorías' },
    { ruta: 'llaves', label: 'Llaves' },
  ];

  return (
    <nav aria-label="Secciones del torneo" className="border-b">
      <ul className="flex flex-wrap">
        {pestanas.map(({ ruta, label }) => (
          <li key={ruta}>
            <NavLink
              to={`/torneos/${torneoId}/${ruta}`}
              // La activa se distingue por la línea inferior y la negrita, no solo por el color.
              className={({ isActive }) =>
                `inline-flex min-h-11 items-center border-b-4 px-2 text-sm sm:px-4 leading-relaxed focus-visible:outline focus-visible:outline-3 focus-visible:outline-secondary ${
                  isActive
                    ? 'border-b-secondary font-semibold text-secondary'
                    : 'border-b-transparent font-medium text-muted-foreground hover:bg-muted hover:text-foreground'
                }`
              }
            >
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
