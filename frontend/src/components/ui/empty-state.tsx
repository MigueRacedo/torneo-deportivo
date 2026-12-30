import type { ReactNode } from 'react';

/** Recuadro para un listado vacío: qué falta y, en `children`, cómo empezar. */
export function EmptyState({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-dashed border-input bg-card p-6 text-left">
      <p className="text-base leading-relaxed font-semibold">{titulo}</p>
      {children && <p className="text-sm leading-relaxed text-muted-foreground">{children}</p>}
    </div>
  );
}
