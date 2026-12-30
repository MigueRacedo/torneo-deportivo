import { useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { formatearGraduacion } from '@/components/categorias/graduacion';
import { CompetidorForm, type DatosContacto } from '@/components/competidores/CompetidorForm';
import { AvisoPlanificacionCerrada } from '@/components/torneos/AvisoPlanificacionCerrada';
import { ErrorAlert } from '@/components/ui/error-alert';
import { BackLink } from '@/components/ui/text-link';
import { useCompetidores } from '@/hooks/useCompetidores';
import { useTorneo } from '@/hooks/useTorneos';
import { ApiError } from '@/lib/api';
import type { Competidor } from '@/types';

/**
 * Alta de competidores en serie: tras cada carga, el formulario queda listo para el siguiente (foco en Nombre
 * y mismos datos de contacto) y el cargado aparece abajo. El backend no detecta repetidos: esa lista ayuda a verlos.
 */
export default function NuevoCompetidorPage() {
  const { torneoId = '' } = useParams<{ torneoId: string }>();
  const { data: torneo, isLoading, error, refetch } = useTorneo(torneoId);
  const enPlanificacion = torneo?.estado === 'Borrador';
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const { data: competidores } = useCompetidores(torneoId, { enabled: enPlanificacion });

  // Solo los ids, el más nuevo primero: los datos salen del listado en cache (server state en TanStack Query).
  const [idsCargados, setIdsCargados] = useState<string[]>([]);
  const [contacto, setContacto] = useState<DatosContacto>();
  const cargados = idsCargados
    .map((id) => competidores?.find((c) => c.id === id))
    .filter((c): c is Competidor => c !== undefined);

  const onCargado = (competidor: Competidor) => {
    setContacto({
      escuela: competidor.escuela,
      responsable: competidor.responsable,
      telefono: competidor.telefono ?? '',
    });
    setIdsCargados((ids) => [competidor.id, ...ids]);
  };

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <BackLink to={`/torneos/${torneoId}/competidores`}>Volver a competidores</BackLink>
        <h1
          ref={tituloRef}
          tabIndex={-1}
          className="text-2xl leading-relaxed font-bold text-left focus-visible:outline-3 focus-visible:outline-ring"
        >
          Cargar competidores
        </h1>
        {torneo && <p className="text-sm leading-relaxed text-muted-foreground text-left">{torneo.nombre}</p>}
      </header>

      {isLoading && <div className="h-96 animate-pulse rounded-lg bg-muted" aria-hidden="true" />}

      {error && !torneo && (
        <ErrorAlert
          onReintentar={() => {
            // El botón desaparece al recargar: se lleva el foco al título para no perderlo.
            tituloRef.current?.focus();
            void refetch();
          }}
        >
          {error instanceof ApiError ? error.message : 'No se pudo cargar el torneo. Intentá de nuevo.'}
        </ErrorAlert>
      )}

      {torneo && <AvisoPlanificacionCerrada torneo={torneo} que="los competidores" />}

      {enPlanificacion && (
        <>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground text-left">
            Podés cargar varios seguidos: la escuela, el responsable y el teléfono quedan puestos para el siguiente.
            La categoría se asigna más adelante, al generar las llaves.
          </p>

          {/* La key monta un formulario nuevo tras cada carga: garantiza que no queden datos del anterior. */}
          <CompetidorForm
            key={idsCargados.length}
            torneoId={torneoId}
            contacto={contacto}
            enfocarNombre={idsCargados.length > 0}
            onCargado={onCargado}
          />

          {cargados.length > 0 && (
            <section aria-labelledby="cargados-titulo" className="flex max-w-2xl flex-col gap-4 border-t pt-6">
              <h2 id="cargados-titulo" className="text-lg leading-relaxed font-semibold text-left">
                Cargados recién ({cargados.length})
              </h2>
              <ul className="divide-y rounded-lg border bg-card">
                {cargados.map((c) => (
                  <li key={c.id} className="flex flex-col px-4 py-2 text-sm leading-relaxed text-left wrap-anywhere">
                    <span className="font-medium">
                      {c.apellido}, {c.nombre}
                    </span>
                    <span className="text-muted-foreground">
                      {c.sexo === 'F' ? 'Femenino' : 'Masculino'} · {c.edad} años · {c.peso} kg ·{' '}
                      {formatearGraduacion(c.graduacion)} · {c.escuela}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </section>
  );
}
