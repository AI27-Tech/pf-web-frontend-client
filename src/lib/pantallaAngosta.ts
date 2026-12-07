/*
 * Puntos de corte de pantalla del portal.
 *
 *   - "Pantalla angosta" (el `lg` de Tailwind, 1024 px hacia abajo): la barra lateral arranca
 *     contraída, como columna de iconos.
 */
export const PANTALLA_ANGOSTA = '(max-width: 1023px)';

export function esPantallaAngosta(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(PANTALLA_ANGOSTA).matches;
}
