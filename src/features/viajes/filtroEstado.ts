/*
 * Filtro por estado del Historial, compartido por las rutas de viajes.
 *
 * El historial guarda la pestaña activa en la URL (`/viajes?estado=en-transito`). Para que
 * siga activa al moverse entre pantallas de viajes, el detalle la recibe como search param
 * opcional y la reenvía en sus enlaces: así "Volver al historial" regresa a la misma
 * pestaña, incluso al entrar por un enlace directo.
 *
 * Los valores son las claves de los pasos del recorrido del viaje (`CLAVES_PASO`, ver
 * `pasosViaje.ts`), no los 13 estados del contrato. Un `estado` ausente o inválido (p. ej.
 * un enlace viejo con `?estado=CERRADO`) significa "Todos".
 */

import { esClavePaso, type ClavePaso } from '@/features/viajes/pasosViaje';

export interface FiltroEstadoSearch {
  readonly estado?: ClavePaso | undefined;
}

/**
 * `validateSearch` de las rutas que conservan el filtro del historial.
 *
 * Devuelve `estado: undefined` de forma EXPLÍCITA cuando el valor no es válido: TanStack
 * Router mezcla lo que devuelve el validador con el search original, así que un `{}`
 * dejaría pasar el valor inválido (`?estado=CERRADO`) tal cual.
 */
export function validarFiltroEstado(search: Record<string, unknown>): FiltroEstadoSearch {
  return { estado: esClavePaso(search['estado']) ? search['estado'] : undefined };
}

/**
 * Search param para un enlace que debe conservar el filtro: `{}` si no hay filtro, para
 * no ensuciar la URL con un `estado` vacío.
 */
export function conservarFiltro(estado: unknown): FiltroEstadoSearch {
  return esClavePaso(estado) ? { estado } : {};
}
