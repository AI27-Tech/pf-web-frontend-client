/*
 * Punto de corte de "pantalla angosta" (el `lg` de Tailwind) y utilidades para los paneles que
 * cambian de modo con él.
 */
import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';

export const PANTALLA_ANGOSTA = '(max-width: 1023px)';

export function esPantallaAngosta(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(PANTALLA_ANGOSTA).matches;
}

export function useExpandidoSegunPantalla(): [boolean, Dispatch<SetStateAction<boolean>>] {
  const [expandido, setExpandido] = useState(() => !esPantallaAngosta());

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const consulta = window.matchMedia(PANTALLA_ANGOSTA);
    const alCambiar = (evento: MediaQueryListEvent): void => setExpandido(!evento.matches);
    consulta.addEventListener('change', alCambiar);
    return () => consulta.removeEventListener('change', alCambiar);
  }, []);

  return [expandido, setExpandido];
}
