import { useParams } from 'react-router-dom';
import { CategoriaList } from '@/components/categorias/CategoriaList';
import { AvisoPlanificacionCerrada } from '@/components/torneos/AvisoPlanificacionCerrada';
import { useTorneo } from '@/hooks/useTorneos';
import { useAuthStore } from '@/store/authStore';

/** Pestaña Categorías de un torneo (H0002). El alta vive en su propia ruta (`categorias/nueva`). */
export default function CategoriasPage() {
  const { torneoId = '' } = useParams<{ torneoId: string }>();
  const { data: torneo } = useTorneo(torneoId);
  const esCoordinador = useAuthStore((state) => state.usuario?.rol === 'Coordinador');
  // En Activo y Finalizado el backend rechaza tocar las categorías (H0009).
  const enPlanificacion = torneo?.estado === 'Borrador';

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h2 className="text-xl leading-relaxed font-semibold text-left">Categorías</h2>
        {/* La página es de gestión para el Coordinador y de consulta para Profesor y Director (H0006):
            sin esta introducción, un rol de solo lectura ve una pantalla sin acciones y sin explicación. */}
        {!esCoordinador && (
          <p className="text-sm leading-relaxed text-muted-foreground text-left">
            Categorías definidas para este torneo, con sus rangos y cuántos competidores quedaron inscriptos
            en cada una. Las que ya tienen llaves generadas muestran el enlace a su cuadro.
          </p>
        )}
      </header>

      {torneo && esCoordinador && <AvisoPlanificacionCerrada torneo={torneo} que="las categorías" />}

      <CategoriaList torneoId={torneoId} puedeGestionar={esCoordinador && enPlanificacion} />
    </section>
  );
}
