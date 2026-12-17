/*
 * Textos de una posición de la escolta (DEC-159, corte C).
 *
 * Hora en `America/Mexico_City`, 24 h, con la forma "30 nov 2026, 14:05" (DEC-156 #6-#7).
 * Para el cliente, una posición `stale` lleva «Sin actualizar · hace N min» (DEC-159 #16.12).
 */

const FORMATO_HORA = new Intl.DateTimeFormat('es-MX', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/Mexico_City',
  hourCycle: 'h23',
});

const FORMATO_HORA_CORTA = new Intl.DateTimeFormat('es-MX', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'America/Mexico_City',
  hourCycle: 'h23',
});
const RELATIVO = new Intl.RelativeTimeFormat('es-MX', { style: 'short', numeric: 'auto' });

/** "30 nov 2026, 14:05"; el valor crudo si no es una fecha. */
export function formatearHoraPosicion(iso: string): string {
  const fecha = new Date(iso);
  return Number.isNaN(fecha.getTime()) ? iso : FORMATO_HORA.format(fecha);
}

export function formatearHoraCorta(iso: string): string {
  const fecha = new Date(iso);
  return Number.isNaN(fecha.getTime()) ? iso : FORMATO_HORA_CORTA.format(fecha);
}
/** "hace 45 s", "hace 3 min", "hace 2 h", "hace 1 d"; vacío si no es una fecha. */
export function antiguedadPosicion(iso: string, ahora: Date = new Date()): string {
  const instante = new Date(iso).getTime();
  if (Number.isNaN(instante)) return '';
  // Un reloj del navegador atrasado no debe producir "dentro de".
  const segundos = Math.max(0, Math.round((ahora.getTime() - instante) / 1000));
  if (segundos < 60) return RELATIVO.format(-segundos, 'second');
  const minutos = Math.floor(segundos / 60);
  if (minutos < 60) return RELATIVO.format(-minutos, 'minute');
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return RELATIVO.format(-horas, 'hour');
  return RELATIVO.format(-Math.floor(horas / 24), 'day');
}

/** Motive manda `-1` cuando no conoce el rumbo; `0` es norte. */
export function textoRumbo(rumbo: number | null | undefined): string {
  if (rumbo === null || rumbo === undefined || rumbo < 0) return 'sin rumbo';
  return `${rumbo}°`;
}

/**
 * `0` es una unidad detenida, no ausencia. La fuente es siempre Motive (kph), por eso la
 * unidad va fija: el contrato del cliente no trae el campo `fuente`.
 */
export function textoVelocidad(velocidad: number | null | undefined): string {
  if (velocidad === null || velocidad === undefined) return 'sin dato';
  return `${velocidad} km/h`;
}

/** «Sin actualizar · hace N min» (DEC-159 #16.12). N en minutos enteros, mínimo 1. */
export function etiquetaSinActualizar(iso: string, ahora: Date = new Date()): string {
  const minutos = Math.max(1, Math.floor((ahora.getTime() - new Date(iso).getTime()) / 60_000));
  return `Sin actualizar · hace ${Number.isNaN(minutos) ? '?' : minutos} min`;
}
