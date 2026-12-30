import { useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CompetidorList } from '@/components/competidores/CompetidorList';
import { AvisoPlanificacionCerrada } from '@/components/torneos/AvisoPlanificacionCerrada';
import { buttonVariants } from '@/components/ui/button';
import { useCompetidores } from '@/hooks/useCompetidores';
import { useTorneo } from '@/hooks/useTorneos';

/** Pestaña Competidores de un torneo (H0004), solo Coordinador. El alta vive en `competidores/nuevo`. */
export default function CompetidoresPage() {
  const { torneoId = '' } = useParams<{ torneoId: string }>();
  const { data: torneo } = useTorneo(torneoId);
  const { data: competidores } = useCompetidores(torneoId);
  // Fuera de Borrador el backend rechaza tocar competidores (H0009).
  const enPlanificacion = torneo?.estado === 'Borrador';
  const tituloRef = useRef<HTMLHeadingElement>(null);

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h2
          ref={tituloRef}
          tabIndex={-1}
          className="text-xl leading-relaxed font-semibold text-left focus-visible:outline-3 focus-visible:outline-ring"
        >
          Competidores{competidores && ` (${competidores.length})`}
        </h2>
        {enPlanificacion && (
          <Link to={`/torneos/${torneoId}/competidores/nuevo`} className={buttonVariants({ variant: 'secondary' })}>
            Cargar competidores
          </Link>
        )}
      </header>

      {torneo && <AvisoPlanificacionCerrada torneo={torneo} que="los competidores" />}

      <CompetidorList
        torneoId={torneoId}
        puedeGestionar={enPlanificacion}
        enfocarTitulo={() => tituloRef.current?.focus({ preventScroll: true })}
      />
    </section>
  );
}
