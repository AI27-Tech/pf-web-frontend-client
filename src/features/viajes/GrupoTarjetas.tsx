/*
 * GrupoTarjetas: elección única entre opciones presentadas como tarjetas seleccionables
 * (`RadioCard`). Es un `fieldset` con su `legend`, así que los lectores de pantalla anuncian la
 * pregunta y la opción. Presentacional: el valor vive en quien lo usa.
 */

import { useId, type ReactNode } from 'react';
import { RadioCard } from '@/components/ui/RadioCard';
import { cx } from '@/lib/utils';

export interface OpcionTarjeta<V extends string> {
  readonly value: V;
  readonly label: string;
  /** Icono decorativo; debe traer `aria-hidden`. */
  readonly icon?: ReactNode;
  /** Si se da, la tarjeta muestra la imagen en lugar del icono. */
  readonly imagen?: string;
}

interface GrupoTarjetasProps<V extends string> {
  readonly legend: string;
  readonly value: V | '';
  readonly options: readonly OpcionTarjeta<V>[];
  readonly onChange: (valor: V) => void;
  /** Tarjetas por fila en pantallas medianas y grandes. */
  readonly columnas?: 2 | 3;
}

export function GrupoTarjetas<V extends string>({
  legend,
  value,
  options,
  onChange,
  columnas = 2,
}: GrupoTarjetasProps<V>) {
  const nombre = useId();

  return (
    <fieldset className="m-0 w-full max-w-136 min-w-0 flex-1 border-0 p-0">
      <legend className="text-on-surface-variant mb-2 p-0 text-xs font-medium tracking-wide uppercase">
        {legend}
      </legend>
      <div
        className={cx(
          'grid grid-cols-1 gap-3 sm:grid-cols-[repeat(2,minmax(0,1fr))]',
          columnas === 3 && 'md:grid-cols-3',
        )}
      >
        {options.map((opcion) => (
          <RadioCard
            key={opcion.value}
            name={nombre}
            value={opcion.value}
            checked={opcion.value === value}
            onChange={(valor) => onChange(valor as V)}
            title={opcion.label}
            icon={opcion.icon}
            {...(opcion.imagen === undefined
              ? {}
              : { image: { src: opcion.imagen, alt: opcion.label } })}
          />
        ))}
      </div>
    </fieldset>
  );
}
