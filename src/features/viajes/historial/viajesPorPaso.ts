/*
 * viajesPorPaso — agrupa y cuenta los viajes del Historial por paso del recorrido.
 *
 * Funciones puras. El agrupamiento NO se define aquí: se delega en `pasoDelViaje`
 * (`pasosViaje.ts`), que es el único lugar donde un estado del contrato se traduce a un
 * paso.
 */

import type { ViajeResumen } from '@/lib/contracts';
import {
  CLAVES_PASO,
  pasoDeClave,
  pasoDelViaje,
  type ClavePaso,
} from '@/features/viajes/pasosViaje';

export function viajesDelPaso(
  viajes: readonly ViajeResumen[],
  clave?: ClavePaso,
): readonly ViajeResumen[] {
  if (clave === undefined) return viajes;
  const paso = pasoDeClave(clave);
  return viajes.filter((viaje) => pasoDelViaje(viaje.estado) === paso);
}

export interface ConteoPorPaso {
  readonly todos: number;
  readonly porClave: Readonly<Record<ClavePaso, number>>;
}

export function contarPorPaso(viajes: readonly ViajeResumen[]): ConteoPorPaso {
  const porClave = Object.fromEntries(CLAVES_PASO.map((clave) => [clave, 0])) as Record<
    ClavePaso,
    number
  >;
  for (const viaje of viajes) {
    const paso = pasoDelViaje(viaje.estado);
    const clave = paso === null ? undefined : CLAVES_PASO[paso];
    if (clave !== undefined) porClave[clave] += 1;
  }
  return { todos: viajes.length, porClave };
}
