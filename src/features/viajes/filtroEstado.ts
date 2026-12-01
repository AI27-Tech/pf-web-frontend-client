/*
 * Filtro por estado del Historial, compartido por las rutas de viajes.
 *
 * El historial guarda su filtro en la URL (`/viajes?estado=CERRADO`). Para que el filtro
 * siga activo al moverse entre pantallas de viajes, el detalle y la conversación lo
 * reciben como search param opcional y lo reenvían en sus enlaces: así "Volver al
 * historial" regresa al mismo listado filtrado, incluso al entrar por un enlace directo.
 *
 * Desde tracer.45 el historial lista solicitudes y viajes en un solo listado (DEC-148 #32),
 * así que el filtro admite un estado de cualquiera de los dos agregados. Ninguna HU decide
 * todavía cómo se agrupan "en curso" y "cerrado" para las solicitudes (E2-HU-011,
 * pendiente), por eso el filtro es por estado exacto.
 *
 * Un `estado` ausente o inválido significa "sin filtro" (todos).
 */

import { esFiltroEstado, type FiltroEstado } from '@/lib/contracts';

export interface FiltroEstadoSearch {
  readonly estado?: FiltroEstado;
}

/** `validateSearch` de las rutas que conservan el filtro del historial. */
export function validarFiltroEstado(search: Record<string, unknown>): FiltroEstadoSearch {
  return esFiltroEstado(search['estado']) ? { estado: search['estado'] } : {};
}

/**
 * Search param para un enlace que debe conservar el filtro: `{}` si no hay filtro, para
 * no ensuciar la URL con un `estado` vacío.
 */
export function conservarFiltro(estado: unknown): FiltroEstadoSearch {
  return esFiltroEstado(estado) ? { estado } : {};
}
