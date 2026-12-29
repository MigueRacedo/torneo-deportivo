import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface TextLinkProps {
  to: string;
  children: ReactNode;
  className?: string;
}

/** Enlace de navegación en texto azul, con área táctil de 44px y foco visible. */
export function TextLink({ to, children, className }: TextLinkProps) {
  return (
    <Link
      to={to}
      className={cn(
        'inline-flex min-h-11 items-center self-start text-sm leading-relaxed font-medium text-secondary underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-3 focus-visible:outline-secondary',
        className,
      )}
    >
      {children}
    </Link>
  );
}

/** Enlace "← Volver a…" que encabeza las páginas internas. */
export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <TextLink to={to} className="font-normal">
      ← {children}
    </TextLink>
  );
}
