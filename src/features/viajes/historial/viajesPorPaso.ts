import { esSolicitud, type FilaHistorial } from '@/lib/api/historial';
import {
  CLAVES_PASO,
  pasoDeClave,
  pasoDeSolicitud,
  pasoDelViaje,
  type ClavePaso,
} from '@/features/viajes/pasosViaje';

export function pasoDeFila(fila: FilaHistorial): number | null {
  return esSolicitud(fila) ? pasoDeSolicitud(fila.estado) : pasoDelViaje(fila.estado);
}

export function filasDelPaso(
  filas: readonly FilaHistorial[],
  clave?: ClavePaso,
): readonly FilaHistorial[] {
  if (clave === undefined) return filas;
  const paso = pasoDeClave(clave);
  return filas.filter((fila) => pasoDeFila(fila) === paso);
}

export interface ConteoPorPaso {
  readonly todos: number;
  readonly porClave: Readonly<Record<ClavePaso, number>>;
}

export function contarPorPaso(filas: readonly FilaHistorial[]): ConteoPorPaso {
  const porClave = Object.fromEntries(CLAVES_PASO.map((clave) => [clave, 0])) as Record<
    ClavePaso,
    number
  >;
  for (const fila of filas) {
    const paso = pasoDeFila(fila);
    const clave = paso === null ? undefined : CLAVES_PASO[paso];
    if (clave !== undefined) porClave[clave] += 1;
  }
  return { todos: filas.length, porClave };
}
