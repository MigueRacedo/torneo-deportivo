import type { Categoria, TorneoEstado } from '@/types';

/** Acciones que puede ofrecer la barra de próximo paso. */
export type AccionPaso =
  | 'nuevaCategoria'
  | 'cargarCompetidores'
  | 'generarLlaves'
  | 'iniciar'
  | 'finalizar'
  | 'verLlaves'
  | 'volverAPlanificacion'
  | 'finalizarDeTodosModos';

export interface PasoTorneo {
  mensaje: string;
  /** El único botón rojo de la página; null si no hay nada que hacer avanzar. */
  principal: AccionPaso | null;
  secundarias: AccionPaso[];
}

// Con menos de 2 competidores ninguna categoría llega a tener llave.
const MINIMO_COMPETIDORES = 2;

/**
 * Qué le toca hacer al Coordinador, según la etapa del torneo y el avance de sus categorías.
 *
 * Respeta los guards del backend (H0009): no propone acciones que respondería con 409.
 * `totalCompetidores` en undefined significa "no se sabe" (la consulta falló): no frena la generación.
 */
export function calcularProximoPaso(
  estado: TorneoEstado,
  categorias: Categoria[],
  totalCompetidores?: number,
): PasoTorneo {
  const conLlaves = categorias.filter((c) => c.llavesGeneradas);

  if (estado === 'Finalizado') {
    return {
      mensaje: 'El torneo está cerrado: queda disponible solo para consulta.',
      principal: null,
      secundarias: ['verLlaves'],
    };
  }

  if (estado === 'Activo') {
    // Igual que el backend, el cierre mira solo las categorías con llaves.
    const pendientes = conLlaves.filter((c) => c.estado !== 'Finalizada').length;
    if (pendientes === 0) {
      return {
        mensaje: 'Todas las categorías con llaves tienen campeón. Ya podés cerrar el torneo.',
        principal: 'finalizar',
        secundarias: ['verLlaves'],
      };
    }

    const hayResultados = conLlaves.some((c) => c.estado === 'EnCurso' || c.estado === 'Finalizada');
    return {
      mensaje: `Registrá los ganadores en las llaves. Categorías terminadas: ${conLlaves.length - pendientes} de ${conLlaves.length}.`,
      principal: null,
      secundarias: hayResultados
        ? ['verLlaves', 'finalizarDeTodosModos']
        : ['verLlaves', 'volverAPlanificacion', 'finalizarDeTodosModos'],
    };
  }

  if (categorias.length === 0) {
    return {
      mensaje: 'Creá las categorías en las que se va a competir.',
      principal: 'nuevaCategoria',
      secundarias: ['cargarCompetidores'],
    };
  }

  if (conLlaves.length > 0) {
    return {
      mensaje: 'Ya hay llaves armadas. Cuando empiece la competencia, iniciá el torneo.',
      principal: 'iniciar',
      secundarias:
        conLlaves.length < categorias.length ? ['nuevaCategoria', 'generarLlaves'] : ['nuevaCategoria'],
    };
  }

  if (totalCompetidores != null && totalCompetidores < MINIMO_COMPETIDORES) {
    return {
      mensaje: 'Cargá a los competidores: hacen falta al menos 2 para armar una llave.',
      principal: 'cargarCompetidores',
      secundarias: ['nuevaCategoria'],
    };
  }

  return {
    mensaje: 'Cuando estén todas las categorías y todos los competidores, generá las llaves.',
    principal: 'generarLlaves',
    secundarias: ['nuevaCategoria'],
  };
}
