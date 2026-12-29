import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { buttonVariants } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useGenerarLlaves } from '@/hooks/useBracket';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';

/**
 * Botón que dispara la generación de llaves del torneo: clasifica a los competidores y arma los brackets.
 * Pide confirmación porque las llaves no se pueden rehacer. Muestra un resumen en un toast y lleva a la vista de llaves del torneo con el detalle completo.
 * `variant`: rojo (`default`) si es el próximo paso del torneo; `outline` si es una acción secundaria.
 */
export function GenerarLlavesButton({
  torneoId,
  variant = 'default',
}: {
  torneoId: string;
  variant?: 'default' | 'outline';
}) {
  const { mutate, isPending } = useGenerarLlaves(torneoId);
  const navigate = useNavigate();

  const onGenerar = () =>
    mutate(undefined, {
      onSuccess: (res) => {
        const generadas = res.categorias.filter((c) => c.llavesGeneradas).length;
        const sinClasificar =
          res.competidoresSinClasificar > 0
            ? ` ${res.competidoresSinClasificar} competidor(es) sin clasificar.`
            : '';
        if (generadas === 0) {
          toast.info(`No se generaron llaves (ninguna categoría con 2+ competidores).${sinClasificar}`);
        } else {
          toast.success(`Llaves generadas en ${generadas} categoría(s).${sinClasificar}`);
        }
        // Se navega siempre, incluso sin llaves generadas: la vista muestra qué categorías quedaron
        // afuera y qué competidores no encajaron, que es justo lo que hay que revisar en ese caso.
        navigate(`/torneos/${torneoId}/llaves`);
      },
      onError: (err) =>
        toast.error(err instanceof ApiError ? err.message : 'No se pudieron generar las llaves.'),
    });

  return (
    <ConfirmDialog
      trigger={isPending ? 'Generando llaves…' : 'Generar llaves'}
      disabled={isPending}
      triggerClassName={cn(buttonVariants({ variant }), 'px-6')}
      title="Generar llaves"
      description="Se arma el cuadro de cada categoría que reciba 2 o más competidores. Esas categorías quedan bloqueadas y sus llaves no se pueden rehacer: antes de seguir, revisá que estén cargados todos los competidores."
      confirmLabel="Generar llaves"
      confirmVariant="default"
      onConfirm={onGenerar}
    />
  );
}
