/*
 * ordenViajes — el orden de las columnas de la tabla del Historial. Funciones puras.
 *
 * Cada columna ordenable tiene una clave y se ordena así:
 *   - ID, Origen, Destino, Tracto, Estado: alfabético (sin distinguir mayúsculas ni acentos,
 *     con los números por su valor: "viaje-2" va antes que "viaje-10"). Estado se ordena por
 *     la etiqueta que se ve ("En tránsito"), no por el token del contrato.
 *   - Fecha del servicio: cronológico.
 *   - Incidencias: ascendente = emergencia (rojo), luego incidencia (amarillo), luego nada.
 *     Descendente es el inverso.
 *
 * Reglas comunes:
 *   - Un viaje SIN el dato (destino, tracto o fecha ausentes; indicador aún sin resolver) va
 *     siempre al final, en ambas direcciones: un hueco no es ni "menor" ni "mayor".
 *   - El orden es estable: los empates conservan el orden en que llegó la lista.
 *   - Ordenar nunca modifica la lista recibida.
 *
 * El orden se aplica sobre TODA la lista filtrada, antes de paginar: no solo sobre la página
 * visible.
 */

import type { ViajeResumen } from '@/lib/contracts';
import { etiquetaDeEstado } from '@/features/viajes/etiquetaEstado';
import { textoTracto } from './formatoCeldas';
import type { IndicadorViaje } from './useIndicadorViaje';

const CLAVES_ORDEN = [
  'id',
  'origen',
  'destino',
  'tracto',
  'fecha',
  'estado',
  'incidencias',
] as const;

export type ClaveOrden = (typeof CLAVES_ORDEN)[number];

export function esClaveOrden(valor: string): valor is ClaveOrden {
  return (CLAVES_ORDEN as readonly string[]).includes(valor);
}

export type DireccionOrden = 'asc' | 'desc';

export interface Orden {
  readonly clave: ClaveOrden;
  readonly direccion: DireccionOrden;
}

export type IndicadorDe = (viajeId: string) => IndicadorViaje | null;

/**
 * Al pulsar una columna: sin orden -> ascendente -> descendente -> sin orden
 */
export function siguienteOrden(actual: Orden | null, clave: ClaveOrden): Orden | null {
  if (actual === null || actual.clave !== clave) return { clave, direccion: 'asc' };
  return actual.direccion === 'asc' ? { clave, direccion: 'desc' } : null;
}

const COLACION = new Intl.Collator('es-MX', { numeric: true, sensitivity: 'base' });

/** Posición de cada indicador en orden ascendente: rojo, amarillo, nada. */
const RANGO_INDICADOR: Readonly<Record<IndicadorViaje, number>> = {
  emergencia: 0,
  incidencia: 1,
  ninguno: 2,
};

/** Valor de un viaje en una columna, o `null` si no tiene dato. */
type Valor = string | number | null;

function valorDe(viaje: ViajeResumen, clave: ClaveOrden, indicadorDe: IndicadorDe): Valor {
  switch (clave) {
    case 'id':
      return viaje.id;
    case 'origen':
      return viaje.origen;
    case 'destino':
      return viaje.destino ?? null;
    case 'tracto':
      return textoTracto(viaje.tracto) ?? null;
    case 'estado':
      return etiquetaDeEstado(viaje.estado);
    case 'fecha': {
      if (viaje.fecha_hora_servicio === undefined) return null;
      const instante = Date.parse(viaje.fecha_hora_servicio);
      return Number.isNaN(instante) ? null : instante;
    }
    case 'incidencias': {
      const indicador = indicadorDe(viaje.id);
      return indicador === null ? null : RANGO_INDICADOR[indicador];
    }
  }
}

function comparar(a: string | number, b: string | number): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return COLACION.compare(String(a), String(b));
}

export function ordenarViajes(
  viajes: readonly ViajeResumen[],
  orden: Orden | null,
  indicadorDe: IndicadorDe,
): readonly ViajeResumen[] {
  if (orden === null) return viajes;
  const signo = orden.direccion === 'asc' ? 1 : -1;
  const filas = viajes.map((viaje) => ({ viaje, valor: valorDe(viaje, orden.clave, indicadorDe) }));
  filas.sort((x, y) => {
    if (x.valor === null || y.valor === null) {
      if (x.valor === y.valor) return 0;
      return x.valor === null ? 1 : -1;
    }
    return signo * comparar(x.valor, y.valor);
  });
  return filas.map((fila) => fila.viaje);
}
