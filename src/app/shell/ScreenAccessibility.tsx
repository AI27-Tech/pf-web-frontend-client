/*
 * ScreenAccessibility: título de la pestaña y foco al cambiar de pantalla.
 */
import { useEffect, useRef } from 'react';
import { useRouter, useRouterState } from '@tanstack/react-router';
import { resolveScreenIdentity, resolveScreenTitle } from '@/lib/navigation/screenMetadata';

/** Id del contenedor principal. */
const ID_CONTENIDO = 'contenido';

/*
 * El router procesa `popstate` dentro de su propio listener. Esta señal se registra al
 * cargar el módulo, antes de que arranque el router, para no perder atrás/adelante.
 */
let navegacionDeHistorialPendiente = false;
if (typeof window !== 'undefined') {
  window.addEventListener(
    'popstate',
    () => {
      navegacionDeHistorialPendiente = true;
    },
    true,
  );
}

/**
 * Lleva el foco al `h1` de la pantalla nueva; si no hay, al contenedor principal.
 *
 * `focus()` mueve el foco y el scroll al instante, sin animación, así que no hay
 * movimiento que `prefers-reduced-motion` tenga que apagar.
 */
function enfocarEncabezado(): void {
  const contenido = document.getElementById(ID_CONTENIDO);
  const destino = contenido?.querySelector<HTMLElement>('h1') ?? contenido;
  if (!destino) return;
  // `-1`: enfocable por código, sin entrar en el orden del tabulador.
  destino.tabIndex = -1;
  destino.focus();
}

/**
 * Mantiene el título de la pestaña sincronizado con la ruta y mueve el foco al
 * encabezado SOLO cuando la persona provoca el cambio de pantalla (clic, teclado,
 * atrás/adelante).
 */
export function ScreenAccessibility() {
  const router = useRouter();
  const pathname = useRouterState({ select: (estado) => estado.location.pathname });
  const title = resolveScreenTitle(pathname);
  const identidadPrevia = useRef(resolveScreenIdentity(pathname));
  const personaNavega = useRef(false);
  const cuadro = useRef<number | null>(null);

  useEffect(() => {
    document.title = title;
  }, [title]);

  useEffect(() => {
    const permitirSiguienteRender = (): void => {
      personaNavega.current = true;
    };
    const cancelarCuadroPendiente = (): void => {
      if (cuadro.current === null) return;
      cancelAnimationFrame(cuadro.current);
      cuadro.current = null;
    };

    // La navegación puede venir de ratón, teclado, tecnología de asistencia o del historial.
    window.addEventListener('pointerdown', permitirSiguienteRender, true);
    window.addEventListener('keydown', permitirSiguienteRender, true);
    window.addEventListener('click', permitirSiguienteRender, true);

    // `onRendered` se emite al terminar de pintar la ruta nueva, no al empezar a cargarla.
    const cancelarSuscripcion = router.subscribe('onRendered', () => {
      const identidad = resolveScreenIdentity(router.state.location.pathname);
      const cambio = identidad !== identidadPrevia.current;
      const iniciadaPorPersona = personaNavega.current || navegacionDeHistorialPendiente;

      identidadPrevia.current = identidad;
      personaNavega.current = false;
      navegacionDeHistorialPendiente = false;
      if (!cambio || !iniciadaPorPersona) return;

      cancelarCuadroPendiente();
      cuadro.current = requestAnimationFrame(() => {
        cuadro.current = null;
        enfocarEncabezado();
      });
    });

    return () => {
      cancelarSuscripcion();
      cancelarCuadroPendiente();
      window.removeEventListener('pointerdown', permitirSiguienteRender, true);
      window.removeEventListener('keydown', permitirSiguienteRender, true);
      window.removeEventListener('click', permitirSiguienteRender, true);
    };
  }, [router]);

  return null;
}
