/*
 * Búsqueda de texto del Historial. Compara con lo que la tabla muestra en cada columna (no con
 * los demás destinos ni con la marca o el modelo del tracto), para que cada resultado deje
 * ver por qué coincidió.
 */

import type { FilaHistorial } from '@/lib/api/historial';
import { textoDestino, textoTracto } from './formatoCeldas';

export function coincideConBusqueda(fila: FilaHistorial, busqueda: string): boolean {
  return [fila.id, fila.origen, textoDestino(fila.destinos), textoTracto(fila.tracto)].some(
    (texto) => texto?.toLowerCase().includes(busqueda) === true,
  );
}
