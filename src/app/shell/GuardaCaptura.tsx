/*
 * Pide confirmar antes de salir de una pantalla con datos sin enviar: cambio de ruta
 * (useBlocker) o cierre/recarga de la pestaña (beforeunload, que activa useBlocker).
 * Va una sola vez en la raíz para que dos pantallas con captura no pidan dos confirmaciones.
 */
import { useBlocker } from '@tanstack/react-router';
import { hayCapturaPendiente } from '@/lib/capturaPendiente';
import { tokenStore } from '@/lib/api/tokenStore';

const MENSAJE = 'Tienes información sin enviar. Si sales, se perderá. ¿Quieres salir?';

// Sin sesión no se bloquea: el corte de sesión ya navega al login y ahí se avisa.
const debeProteger = (): boolean => hayCapturaPendiente() && tokenStore.getAccessToken() !== null;

export function GuardaCaptura() {
  useBlocker({
    shouldBlockFn: ({ current, next }) =>
      // Cambiar solo los parámetros de búsqueda de la misma pantalla no pierde la captura.
      current.pathname !== next.pathname && debeProteger() && !window.confirm(MENSAJE),
    enableBeforeUnload: debeProteger,
  });
  return null;
}
