import { useParams } from 'react-router-dom';
import { CompetidorForm } from '@/components/competidores/CompetidorForm';
import { CompetidorList } from '@/components/competidores/CompetidorList';
import { AvisoPlanificacionCerrada } from '@/components/torneos/AvisoPlanificacionCerrada';
import { useTorneo } from '@/hooks/useTorneos';

/** Pestaña Competidores de un torneo (H0004): listado + alta (solo Coordinador). */
export default function CompetidoresPage() {
  const { torneoId = '' } = useParams<{ torneoId: string }>();
  const { data: torneo } = useTorneo(torneoId);
  // Fuera de Borrador el backend rechaza tocar competidores (H0009).
  const enPlanificacion = torneo?.estado === 'Borrador';

  return (
    <section className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h2 className="text-xl leading-relaxed font-semibold text-left">Competidores</h2>
        {enPlanificacion && (
          <p className="text-sm leading-relaxed text-muted-foreground text-left">
            Cargá a todos los competidores del torneo. La categoría se les asigna más adelante, al armar las llaves.
          </p>
        )}
      </header>

      {torneo && <AvisoPlanificacionCerrada torneo={torneo} que="los competidores" />}

      <CompetidorList torneoId={torneoId} puedeGestionar={enPlanificacion} />

      {enPlanificacion && (
        <section className="flex flex-col gap-6 border-t pt-8">
          <h3 className="text-lg leading-relaxed font-semibold text-left">Cargar competidor</h3>
          <CompetidorForm torneoId={torneoId} />
        </section>
      )}
    </section>
  );
}
