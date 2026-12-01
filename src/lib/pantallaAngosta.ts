/*
 * Puntos de corte de pantalla y utilidades para los paneles que cambian de modo con ellos.
 *
 *   - "Pantalla angosta" (el `lg` de Tailwind, 1024 px): la barra lateral y el panel de la
 *     conversación dejan de ocupar lugar y pasan a flotar sobre el contenido.
 *   - "Sin espacio para el panel abierto" (1280 px): el panel todavía ocupa su lugar, pero abierto
 *     (22 rem) junto a la barra expandida (16 rem) deja al contenido menos de 37 rem, así que
 *     arranca CONTRAÍDO a una franja. Abierto solo desde 1280 px.
 *
 * Con dos cortes en vez de uno, el ancho del contenido solo cae una vez al achicar la ventana en
 * lugar de subir y bajar, y las pantallas que miden el suyo (el detalle del viaje) no se reordenan
 * en cada corte. El detalle de las medidas está en `features/viajes/detalleLayout.ts`.
 */
import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';

export const PANTALLA_ANGOSTA = '(max-width: 1023px)';
/** Por debajo de este ancho el panel de la conversación arranca contraído. */
export const PANEL_ARRANCA_CONTRAIDO = '(max-width: 1279px)';

export function esPantallaAngosta(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(PANTALLA_ANGOSTA).matches;
}

/** ¿Está la ventana por debajo del ancho en que el panel arranca abierto? */
function panelArrancaContraido(): boolean {
  return (
    typeof window.matchMedia === 'function' && window.matchMedia(PANEL_ARRANCA_CONTRAIDO).matches
  );
}

/**
 * Estado abierto o cerrado de un panel que arranca abierto solo en pantallas anchas (desde
 * 1280 px) y que sigue a la ventana al cruzar ese ancho. El usuario puede abrirlo y cerrarlo a mano.
 */
export function useExpandidoSegunPantalla(): [boolean, Dispatch<SetStateAction<boolean>>] {
  const [expandido, setExpandido] = useState(() => !panelArrancaContraido());

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const consulta = window.matchMedia(PANEL_ARRANCA_CONTRAIDO);
    const alCambiar = (evento: MediaQueryListEvent): void => setExpandido(!evento.matches);
    consulta.addEventListener('change', alCambiar);
    return () => consulta.removeEventListener('change', alCambiar);
  }, []);

  return [expandido, setExpandido];
}
