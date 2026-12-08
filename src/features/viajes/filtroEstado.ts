/*
 * Pestaña del Historial en la URL (`?estado=en-transito`). El detalle la conserva para volver a
 * la misma pestaña.
 */
import { esClavePaso, type ClavePaso } from '@/features/viajes/pasosViaje';

export interface FiltroEstadoSearch {
  readonly estado?: ClavePaso | undefined;
}

/** `undefined` explícito: TanStack Router mezcla el resultado con el search original. */
export function validarFiltroEstado(search: Record<string, unknown>): FiltroEstadoSearch {
  return { estado: esClavePaso(search['estado']) ? search['estado'] : undefined };
}

export function conservarFiltro(estado: unknown): FiltroEstadoSearch {
  return esClavePaso(estado) ? { estado } : {};
}
