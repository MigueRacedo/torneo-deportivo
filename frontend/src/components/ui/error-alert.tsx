import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

/** Caja de error de una carga fallida. Con `onReintentar` ofrece volver a pedir los datos. */
export function ErrorAlert({ children, onReintentar }: { children: ReactNode; onReintentar?: () => void }) {
  return (
    <div className="flex flex-col items-start gap-4">
      <p
        role="alert"
        className="w-full rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm leading-relaxed text-destructive"
      >
        {children}
      </p>
      {onReintentar && (
        <Button variant="outline" onClick={onReintentar}>
          Reintentar
        </Button>
      )}
    </div>
  );
}
