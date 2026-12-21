/*
 * Selector de servicio en forma de control segmentado: una barra redondeada con borde y dos
 * segmentos de igual ancho. El segmento activo se hunde con un fondo más oscuro y texto blanco en
 * negritas; el inactivo queda en gris. Es un grupo de radios (un solo valor), así que las flechas
 * del teclado cambian de opción y los lectores de pantalla anuncian "n de 2".
 *
 * Es propio del portal y no usa `Tabs` de la librería, que no tiene esta variante.
 */

import { useId, type ReactNode } from 'react';
import { cx } from '@/lib/utils';

export interface OpcionSelectorServicio<V extends string> {
  readonly value: V;
  readonly label: string;
  readonly icon: ReactNode;
}

export interface SelectorServicioProps<V extends string> {
  readonly value: V;
  readonly options: readonly OpcionSelectorServicio<V>[];
  readonly onChange: (valor: V) => void;
  readonly 'aria-label': string;
  readonly disabled?: boolean;
}

export function SelectorServicio<V extends string>({
  value,
  options,
  onChange,
  disabled = false,
  'aria-label': ariaLabel,
}: SelectorServicioProps<V>) {
  const nombre = useId();

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="border-outline-variant bg-surface-container grid w-fit max-w-full auto-cols-fr grid-flow-col gap-1 rounded-2xl border p-1"
    >
      {options.map((opcion) => {
        const activa = opcion.value === value;
        return (
          <label
            key={opcion.value}
            className={cx(
              'relative flex cursor-pointer items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold transition-colors',
              activa
                ? 'bg-surface-container-lowest text-on-surface'
                : 'text-on-surface-variant hover:text-on-surface',
              disabled && 'cursor-not-allowed opacity-60',
            )}
          >
            <input
              type="radio"
              name={nombre}
              value={opcion.value}
              checked={activa}
              disabled={disabled}
              onChange={() => onChange(opcion.value)}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-xl ring-sky-300 peer-focus-visible:ring-2 peer-focus-visible:ring-offset-1 peer-focus-visible:ring-offset-transparent"
            />
            {opcion.icon}
            <span>{opcion.label}</span>
          </label>
        );
      })}
    </div>
  );
}
