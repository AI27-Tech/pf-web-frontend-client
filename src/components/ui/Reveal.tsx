import type { ReactNode } from 'react';

interface RevealProps {
  /** Retraso en milisegundos antes de empezar. */
  readonly delay?: number;
  readonly className?: string;
  readonly as?: 'div' | 'li';
  readonly inactive?: boolean;
  readonly children: ReactNode;
}

export function Reveal({
  delay = 0,
  className,
  as: Elemento = 'div',
  inactive = false,
  children,
}: RevealProps) {
  return (
    <Elemento
      className={[inactive ? undefined : 'animate-reveal motion-reduce:animate-none', className]
        .filter(Boolean)
        .join(' ')}
      style={delay > 0 && !inactive ? { animationDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Elemento>
  );
}
