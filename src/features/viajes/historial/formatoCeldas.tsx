/*
 * formatoCeldas: formato de las celdas provisionales de la tabla del Historial (Destino, Tracto y
 * Fecha del servicio).
 */

import type { ViajeResumen } from '@/lib/contracts';

export function textoOSinDato(texto: string | undefined) {
  if (texto === undefined || texto === '') {
    return (
      <span className="text-on-surface-variant">
        <span aria-hidden="true">—</span>
        <span className="sr-only">Sin dato</span>
      </span>
    );
  }
  return texto;
}

export function textoTracto(tracto: ViajeResumen['tracto']): string | undefined {
  const partes = [tracto?.economico, tracto?.placas].filter(
    (parte): parte is string => parte !== undefined && parte !== '',
  );
  return partes.length === 0 ? undefined : partes.join(' · ');
}
