/*
 * Estado visible de una posición de la escolta (DEC-171, que completa DEC-165 #3).
 *
 * Un solo lugar decide qué texto, qué insignia y qué tono de marca lleva cada posición, para
 * que el mapa y la lista nunca digan cosas distintas:
 *   - Si el `bff` manda `movimiento` (y lo conocemos), manda sobre `frescura`:
 *       en_marcha  → «En marcha»
 *       detenido   → «Detenido»
 *       estacionado→ «Estacionado desde HH:MM»   (nunca «Sin actualizar»)
 *       sin_senal  → «Sin señal desde HH:MM»
 *     HH:MM es la hora de `located_at` en America/Mexico_City.
 *   - Si `movimiento` no viene (o trae un valor que este portal no conoce), se usa `frescura`:
 *     `stale` → «Sin actualizar · hace N min»; `en_vivo` → insignia «En vivo» (respaldo).
 * El «sin_senal» de `movimiento` NO es la alerta `SIN_SENAL` del viaje: esa el cliente no la ve
 * (DEC-166 #8).
 */
import type { ViajeSeguimiento } from '@/lib/contracts';
import { etiquetaSinActualizar, formatearHoraCorta } from './formatoPosicion';

export type PosicionEscolta = NonNullable<ViajeSeguimiento['posiciones']>[number];

/**
 * `activa`: en marcha o en vivo. `inactiva`: detenida, estacionada o sin actualizar.
 * `alerta`: sin señal. El tono se refleja en la marca con color Y forma, y el texto siempre
 * acompaña: el estado nunca se entiende solo por color.
 */
export type TonoPosicion = 'activa' | 'inactiva' | 'alerta';
export type VarianteInsignia = 'secure' | 'neutral' | 'warning';

export interface EstadoPosicion {
  readonly texto: string;
  readonly tono: TonoPosicion;
  readonly insignia: VarianteInsignia;
  /** El respaldo «En vivo» no repite el texto en la marca; los demás estados sí. */
  readonly enMarca: boolean;
}

export function estadoPosicion(p: PosicionEscolta, ahora: Date = new Date()): EstadoPosicion {
  switch (p.movimiento) {
    case 'en_marcha':
      return { texto: 'En marcha', tono: 'activa', insignia: 'secure', enMarca: true };
    case 'detenido':
      return { texto: 'Detenido', tono: 'inactiva', insignia: 'neutral', enMarca: true };
    case 'estacionado':
      return {
        texto: `Estacionado desde ${formatearHoraCorta(p.located_at)}`,
        tono: 'inactiva',
        insignia: 'neutral',
        enMarca: true,
      };
    case 'sin_senal':
      return {
        texto: `Sin señal desde ${formatearHoraCorta(p.located_at)}`,
        tono: 'alerta',
        insignia: 'warning',
        enMarca: true,
      };
    default:
      // Sin `movimiento` (o un valor nuevo del `bff`).
      return p.frescura === 'stale'
        ? {
            texto: etiquetaSinActualizar(p.located_at, ahora),
            tono: 'inactiva',
            insignia: 'warning',
            enMarca: true,
          }
        : { texto: 'En vivo', tono: 'activa', insignia: 'secure', enMarca: false };
  }
}
