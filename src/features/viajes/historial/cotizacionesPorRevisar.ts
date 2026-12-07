import { esSolicitud, type FilaHistorial } from '@/lib/api/historial';

export interface ResumenCotizacionesPorRevisar {
  readonly cantidad: number;
  readonly detalle: string;
}

const ZONA_VIGENCIA = 'America/Mexico_City';
const MS_POR_DIA = 86_400_000;

function diaDeHoy(ahora: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_VIGENCIA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(ahora);
}

function diasEntre(desde: string, hasta: string): number {
  return Math.round(
    (Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / MS_POR_DIA,
  );
}

function textoDeVencimiento(dias: number, varias: boolean): string {
  if (dias < 0) return varias ? 'La más próxima ya venció' : 'Ya venció';
  const cuando = dias === 0 ? 'hoy' : dias === 1 ? 'mañana' : `en ${dias} días`;
  return varias ? `Vence ${cuando}` : `Vence ${cuando}`;
}

export function resumirCotizacionesPorRevisar(
  filas: readonly FilaHistorial[],
  ahora: Date = new Date(),
): ResumenCotizacionesPorRevisar {
  const vigencias = filas
    .filter(esSolicitud)
    .filter((solicitud) => solicitud.estado === 'COTIZADO')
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

export type CotizacionesPorRevisar =
  | { readonly estado: 'cargando' }
  | { readonly estado: 'error' }
  | ({ readonly estado: 'listo' } & ResumenCotizacionesPorRevisar);
