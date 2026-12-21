/*
 * ContadorCampo: cantidad entera con botones − y +. La etiqueta va a la izquierda y el control a
 * la derecha, dentro de una fila con borde. El valor nunca baja de `min`.
 *
 * Es un `group` etiquetado; el valor se anuncia al cambiar (`aria-live`) y los botones traen su
 * nombre completo ("Disminuir horas extra") para que no dependan del icono.
 */

import { useId } from 'react';
import { Minus, Plus } from 'lucide-react';
import { cx } from '@/lib/utils';

interface ContadorCampoProps {
  readonly label: string;
  readonly value: number;
  readonly onChange: (valor: number) => void;
  readonly min?: number;
  readonly disabled?: boolean;
  readonly vertical?: boolean;
}

const BOTON =
  'border-outline-variant text-on-surface hover:bg-surface-container-highest flex size-9 items-center justify-center rounded-md border transition-colors focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent';

export function ContadorCampo({
  label,
  value,
  onChange,
  min = 0,
  disabled = false,
  vertical = false,
}: ContadorCampoProps) {
  const idEtiqueta = useId();
  const nombre = label.toLowerCase();

  return (
    <div
      role="group"
      aria-labelledby={idEtiqueta}
      className={cx(
        vertical
          ? 'flex h-full flex-col'
          : 'flex min-h-(--ui-control-min-height,3rem) items-center justify-between gap-4 rounded-(--ui-control-radius,0.5rem) border border-(--ui-color-border) bg-(--ui-color-surface) px-4',
      )}
    >
      <span
        id={idEtiqueta}
        className={cx(
          vertical
            ? 'text-on-surface-variant mb-2 text-center text-xs font-medium tracking-wide uppercase'
            : 'text-on-surface text-(length:--ui-font-size-md,0.8125rem)',
        )}
      >
        {label}
      </span>
      <div className={cx('flex items-center gap-3', vertical && 'justify-center')}>
        <button
          type="button"
          className={BOTON}
          aria-label={`Disminuir ${nombre}`}
          disabled={disabled || value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
        >
          <Minus aria-hidden="true" className="size-4" />
        </button>
        <span
          className={cx('text-on-surface min-w-6 text-center text-sm tabular-nums')}
          aria-live="polite"
        >
          {value}
        </span>
        <button
          type="button"
          className={BOTON}
          aria-label={`Aumentar ${nombre}`}
          disabled={disabled}
          onClick={() => onChange(value + 1)}
        >
          <Plus aria-hidden="true" className="size-4" />
        </button>
      </div>
    </div>
  );
}
