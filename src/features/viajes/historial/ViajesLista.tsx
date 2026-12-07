/*
 * ViajesLista: el listado del Historial en teléfono, en lugar de la tabla.
 *
 * Cada viaje es una tarjeta que se despliega: cerrada muestra el ID y el estado; abierta, sus datos
 * (origen, destino, tracto, fecha del servicio e incidencias) y el enlace al detalle. Pueden quedar
 * varias abiertas. Va debajo de las pestañas y arriba de la paginación, que son las de la tabla.
 *
 * Es del portal porque la librería no tiene un componente desplegable de lista (`Table` solo ofrece
 * `responsive="stacked"`, que muestra todos los datos siempre). No ordena: el orden por columna es de
 * la tabla, que es lo que se ve desde 640 px.
 */
import { useId, useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { ChevronDown } from 'lucide-react';
import type { ViajeResumen } from '@/lib/contracts';
import { cx, formatDateTime } from '@/lib/utils';
import { EstadoViajeChip } from '@/features/viajes/EstadoViajeChip';
import { conservarFiltro } from '@/features/viajes/filtroEstado';
import type { ClavePaso } from '@/features/viajes/pasosViaje';
import { textoOSinDato, textoTracto } from './formatoCeldas';
import { IndicadorViaje } from './IndicadorViaje';

/** Un dato del viaje: el nombre a la izquierda y el valor a la derecha. */
function Dato({ nombre, children }: { readonly nombre: string; readonly children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-on-surface-variant m-0 text-sm">{nombre}</dt>
      <dd className="text-on-surface m-0 text-right text-sm font-medium">{children}</dd>
    </div>
  );
}

function ViajeItem({
  viaje,
  estado,
}: {
  readonly viaje: ViajeResumen;
  readonly estado: ClavePaso | undefined;
}) {
  const [abierto, setAbierto] = useState(false);
  const idDetalle = useId();

  return (
    <li className="bg-surface-container rounded-xl p-2">
      <button
        type="button"
        aria-expanded={abierto}
        aria-controls={idDetalle}
        onClick={() => setAbierto((actual) => !actual)}
        className="text-on-surface flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2 text-left"
      >
        <span className="font-semibold">{viaje.id}</span>
        <span className="flex items-center gap-2">
          <EstadoViajeChip estado={viaje.estado} />
          <ChevronDown
            aria-hidden="true"
            className={cx('size-5 shrink-0 transition-transform', abierto && 'rotate-180')}
          />
        </span>
      </button>
      <div id={idDetalle} hidden={!abierto} className="mt-1">
        <dl className="bg-surface-container-high m-0 flex flex-col gap-3 rounded-lg p-3">
          <Dato nombre="Origen">{viaje.origen}</Dato>
          <Dato nombre="Destino">{textoOSinDato(viaje.destino)}</Dato>
          <Dato nombre="Tracto">{textoOSinDato(textoTracto(viaje.tracto))}</Dato>
          <Dato nombre="Fecha del servicio">
            {textoOSinDato(
              viaje.fecha_hora_servicio === undefined
                ? undefined
                : formatDateTime(viaje.fecha_hora_servicio),
            )}
          </Dato>
          <Dato nombre="Incidencias">
            <IndicadorViaje viajeId={viaje.id} />
          </Dato>
        </dl>
        <Link
          to="/viajes/$viajeId"
          params={{ viajeId: viaje.id }}
          search={conservarFiltro(estado)}
          className="text-primary mt-2 flex min-h-11 items-center justify-center text-sm font-semibold hover:underline"
        >
          Ver detalle
        </Link>
      </div>
    </li>
  );
}

export function ViajesLista({
  viajes,
  estado,
  sinResultados,
  className,
}: {
  readonly viajes: readonly ViajeResumen[];
  /** Pestaña activa: el enlace al detalle la lleva para que volver regrese al mismo listado. */
  readonly estado: ClavePaso | undefined;
  /** Lo que se ve cuando no hay viajes que mostrar (el mismo de la tabla). */
  readonly sinResultados: ReactNode;
  readonly className?: string;
}) {
  if (viajes.length === 0) return <div className={className}>{sinResultados}</div>;
  return (
    <ul
      aria-label="Viajes de tu cuenta"
      className={cx('m-0 flex list-none flex-col gap-3 p-0', className)}
    >
      {viajes.map((viaje) => (
        <ViajeItem key={viaje.id} viaje={viaje} estado={estado} />
      ))}
    </ul>
  );
}
