/*
 * Puntos de corte de pantalla del portal.
 *
 *   - "Pantalla angosta" (el `lg` de Tailwind, 1024 px hacia abajo): la barra lateral arranca
 *     contraída, como columna de iconos.
 *   - "Pantalla ancha": lo contrario (desde 1024 px). La usa el panel de mensajes para decidir
 *     dónde pone su burbuja: arriba en pantalla ancha y abajo en las demás.
 */
import { useEffect, useState } from 'react';

export const PANTALLA_ANGOSTA = '(max-width: 1023px)';
const PANTALLA_ANCHA = '(min-width: 1024px)';

export function esPantallaAngosta(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(PANTALLA_ANGOSTA).matches;
}

export function usePantallaAncha(): boolean {
  const [ancha, setAncha] = useState(
    () => typeof window.matchMedia === 'function' && window.matchMedia(PANTALLA_ANCHA).matches,
  );
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const consulta = window.matchMedia(PANTALLA_ANCHA);
    const alCambiar = (evento: MediaQueryListEvent): void => setAncha(evento.matches);
    consulta.addEventListener('change', alCambiar);
    return () => consulta.removeEventListener('change', alCambiar);
  }, []);
  return ancha;
}
