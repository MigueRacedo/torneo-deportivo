import { useParams } from 'react-router-dom';
import { BracketPanel } from '@/components/bracket/BracketPanel';
import { BackLink, TextLink } from '@/components/ui/text-link';
import { useBracket, useBracketLiveUpdates } from '@/hooks/useBracket';
import { useTorneo } from '@/hooks/useTorneos';

/**
 * Vista unitaria del bracket de una sola categoría (H0005): sin las pestañas del torneo ni navegación
 * lateral, para concentrarse en una llave. El panorama completo vive en `/torneos/:torneoId/llaves`.
 */
export default function LlavesCategoriaPage() {
  const { torneoId = '', categoriaId = '' } = useParams<{ torneoId: string; categoriaId: string }>();

  // Mismas query keys que usa BracketPanel: TanStack Query las deduplica, no hay request extra.
  const { data: bracket } = useBracket(torneoId, categoriaId);
  const { data: torneo } = useTorneo(torneoId);

  useBracketLiveUpdates(torneoId);

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <BackLink to={`/torneos/${torneoId}/categorias`}>Volver a categorías</BackLink>
        <h1 className="text-2xl leading-relaxed font-bold text-left">
          {bracket?.categoriaNombre ?? 'Llaves de la categoría'}
        </h1>
        {torneo && (
          <p className="text-sm leading-relaxed text-muted-foreground text-left">Llaves · {torneo.nombre}</p>
        )}
        <TextLink to={`/torneos/${torneoId}/llaves?categoria=${categoriaId}`}>
          Ver todas las llaves del torneo →
        </TextLink>
      </header>

      <BracketPanel torneoId={torneoId} categoriaId={categoriaId} />
    </section>
  );
}
