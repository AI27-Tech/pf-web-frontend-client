/*
 * Orden de las columnas del Historial. Una fila sin el dato va siempre al final, en ambas
 * direcciones, y los empates conservan el orden de llegada.
 */

import { esSolicitud, type FilaHistorial } from '@/lib/api/historial';
import { etiquetaDeEstado, etiquetaDeSolicitud } from '@/features/viajes/etiquetaEstado';
import { textoDestino, textoTracto } from './formatoCeldas';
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

const COLACION = new Intl.Collator('es-MX', { numeric: true, sensitivity: 'base' });

const RANGO_INDICADOR: Readonly<Record<IndicadorViaje, number>> = {
  emergencia: 0,
  incidencia: 1,
  ninguno: 2,
};

type Valor = string | number | null;

function valorDe(viaje: FilaHistorial, clave: ClaveOrden, indicadorDe: IndicadorDe): Valor {
  switch (clave) {
    case 'id':
      return viaje.id;
    case 'origen':
      return viaje.origen;
    case 'destino':
      return textoDestino(viaje.destinos) ?? null;
    case 'tracto':
      return textoTracto(viaje.tracto) ?? null;
    case 'estado':
      return esSolicitud(viaje)
        ? etiquetaDeSolicitud(viaje.estado)
        : etiquetaDeEstado(viaje.estado);
    case 'fecha': {
      if (viaje.fecha_hora_servicio === undefined || viaje.fecha_hora_servicio === null)
        return null;
      const instante = Date.parse(viaje.fecha_hora_servicio);
      return Number.isNaN(instante) ? null : instante;
    }
    case 'incidencias': {
      if (esSolicitud(viaje)) return null;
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
  viajes: readonly FilaHistorial[],
  orden: Orden | null,
  indicadorDe: IndicadorDe,
): readonly FilaHistorial[] {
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
