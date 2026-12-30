import { useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CategoriaList } from '@/components/categorias/CategoriaList';
import { AvisoPlanificacionCerrada } from '@/components/torneos/AvisoPlanificacionCerrada';
import { buttonVariants } from '@/components/ui/button';
import { useCategorias } from '@/hooks/useCategorias';
import { useTorneo } from '@/hooks/useTorneos';
import { useAuthStore } from '@/store/authStore';

/** Pestaña Categorías de un torneo (H0002). El alta vive en su propia ruta (`categorias/nueva`). */
export default function CategoriasPage() {
  const { torneoId = '' } = useParams<{ torneoId: string }>();
  const { data: torneo } = useTorneo(torneoId);
  const { data: categorias } = useCategorias(torneoId);
  const esCoordinador = useAuthStore((state) => state.usuario?.rol === 'Coordinador');
  // En Activo y Finalizado el backend rechaza tocar las categorías (H0009).
  const enPlanificacion = torneo?.estado === 'Borrador';
  const tituloRef = useRef<HTMLHeadingElement>(null);

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2
            ref={tituloRef}
            tabIndex={-1}
            className="text-xl leading-relaxed font-semibold text-left focus-visible:outline-3 focus-visible:outline-ring"
          >
            Categorías{categorias && ` (${categorias.length})`}
          </h2>
          {esCoordinador && enPlanificacion && (
            <Link to={`/torneos/${torneoId}/categorias/nueva`} className={buttonVariants({ variant: 'secondary' })}>
              Nueva categoría
            </Link>
          )}
        </div>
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

      <CategoriaList
        torneoId={torneoId}
        puedeGestionar={esCoordinador && enPlanificacion}
        enfocarTitulo={() => tituloRef.current?.focus({ preventScroll: true })}
      />
    </section>
  );
}
