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
