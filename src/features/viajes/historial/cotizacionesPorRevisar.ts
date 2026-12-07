/*
 * cotizacionesPorRevisar — cifra y texto de la tarjeta «Cotizaciones por revisar» del Historial.
 *
 * Una cotización está «por revisar» cuando su solicitud sigue en `COTIZADO`: el cliente aún no
 * la acepta (el pago lo confirma AI27) ni la rechaza. Funciones puras: `ahora` se recibe para
 * poder fijar el día.
 *
 */

import type { SolicitudResumen } from '@/lib/contracts';

export interface ResumenCotizacionesPorRevisar {
  readonly cantidad: number;
  /** Texto de la línea bajo la cifra. */
  readonly detalle: string;
}

const ZONA_VIGENCIA = 'America/Mexico_City';
const MS_POR_DIA = 86_400_000;

/** Día calendario (`YYYY-MM-DD`) de `ahora` en la Ciudad de México. */
function diaDeHoy(ahora: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_VIGENCIA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(ahora);
}

/** Días calendario de `desde` a `hasta` (ambos `YYYY-MM-DD`); negativo si `hasta` ya pasó. */
function diasEntre(desde: string, hasta: string): number {
  return Math.round(
    (Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / MS_POR_DIA,
  );
}

/** `varias`: hay más de una cotización por revisar y el texto habla de la más próxima. */
function textoDeVencimiento(dias: number, varias: boolean): string {
  if (dias < 0) return varias ? 'La más próxima ya venció' : 'Ya venció';
  const cuando = dias === 0 ? 'hoy' : dias === 1 ? 'mañana' : `en ${dias} días`;
  return varias ? `Vence ${cuando}` : `Vence ${cuando}`;
}

export function resumirCotizacionesPorRevisar(
  solicitudes: readonly SolicitudResumen[],
  ahora: Date = new Date(),
): ResumenCotizacionesPorRevisar {
  const vigencias = solicitudes
    .filter((solicitud) => solicitud.estado === 'COTIZADO' && solicitud.cotizacion !== null)
    .map((solicitud) => solicitud.cotizacion?.vigente_hasta)
    .filter((vigente): vigente is string => vigente !== undefined)
    .sort();

  const primera = vigencias[0];
  if (primera === undefined) return { cantidad: 0, detalle: 'Sin cotizaciones pendientes' };

  const dias = diasEntre(diaDeHoy(ahora), primera);
  return {
    cantidad: vigencias.length,
    detalle: textoDeVencimiento(dias, vigencias.length > 1),
  };
}
