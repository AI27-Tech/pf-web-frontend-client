import type { ReactNode } from 'react';

interface RevealProps {
  /** Retraso en milisegundos antes de empezar. */
  readonly delay?: number;
  readonly className?: string;
  readonly children: ReactNode;
}

export function Reveal({ delay = 0, className, children }: RevealProps) {
  return (
    <div
      className={['animate-reveal motion-reduce:animate-none', className].filter(Boolean).join(' ')}
      style={delay > 0 ? { animationDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}
