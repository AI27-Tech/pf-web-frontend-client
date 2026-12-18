/*
 * ScreenAccessibility: título de la pestaña y foco al cambiar de pantalla.
 */
import { useEffect, useRef } from 'react';
import { useRouter, useRouterState } from '@tanstack/react-router';
import { resolveScreenIdentity, resolveScreenTitle } from '@/lib/navigation/screenMetadata';

/** Id del contenedor principal. */
const ID_CONTENIDO = 'contenido';

/**
 * Cuánto dura la autorización de una acción de la persona si no empieza ninguna
 * navegación. Algunas acciones navegan después de esperar a la red (iniciar o cerrar
 * sesión), así que no puede ser inmediata; pero sí debe vencer: un clic que no navega
 * (abrir Ajustes) no puede hacer que, minutos después, el corte de sesión se tome como
 * una navegación de la persona y le mueva el foco.
 */
export const VENTANA_ACCION_MS = 10_000;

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
  const navegando = useRef(false);
  const vencimiento = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cuadro = useRef<number | null>(null);

  useEffect(() => {
    document.title = title;
  }, [title]);

  useEffect(() => {
    const cancelarVencimiento = (): void => {
      if (vencimiento.current === null) return;
      clearTimeout(vencimiento.current);
      vencimiento.current = null;
    };
    const permitirSiguienteRender = (): void => {
      personaNavega.current = true;
      // Cada acción reinicia la ventana. Si al vencer hay una navegación en curso, la
      // autorización se conserva hasta que termine de pintar; si no, se descarta.
      cancelarVencimiento();
      vencimiento.current = setTimeout(() => {
        vencimiento.current = null;
        if (!navegando.current) personaNavega.current = false;
      }, VENTANA_ACCION_MS);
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

    const cancelarInicio = router.subscribe('onBeforeNavigate', () => {
      navegando.current = true;
    });

    // `onRendered` se emite al terminar de pintar la ruta nueva, no al empezar a cargarla.
    const cancelarSuscripcion = router.subscribe('onRendered', () => {
      const identidad = resolveScreenIdentity(router.state.location.pathname);
      const cambio = identidad !== identidadPrevia.current;
      const iniciadaPorPersona = personaNavega.current || navegacionDeHistorialPendiente;

      identidadPrevia.current = identidad;
      personaNavega.current = false;
      navegando.current = false;
      cancelarVencimiento();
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
      cancelarInicio();
      cancelarVencimiento();
      cancelarCuadroPendiente();
      window.removeEventListener('pointerdown', permitirSiguienteRender, true);
      window.removeEventListener('keydown', permitirSiguienteRender, true);
      window.removeEventListener('click', permitirSiguienteRender, true);
    };
  }, [router]);

  return null;
}
