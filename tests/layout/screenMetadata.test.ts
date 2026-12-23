/*
 * Títulos de pestaña e identidad de pantalla del portal (lo que decide los textos).
 */
import { describe, expect, it } from 'vitest';
import {
  TITULO_SIN_PANTALLA,
  buildScreenTitle,
  resolveScreenIdentity,
  resolveScreenTitle,
} from '@/lib/navigation/screenMetadata';

describe('resolveScreenTitle', () => {
  it.each([
    ['/login', 'Iniciar sesión · AI27'],
    ['/viajes', 'Historial de Viajes · AI27'],
    ['/viajes/new', 'Solicitar nuevo servicio · AI27'],
    ['/viajes/VJ-123', 'Viaje VJ-123 · AI27'],
    ['/configuracion', 'Configuración · AI27'],
    ['/ruta-que-no-existe', 'Esta página no existe · AI27'],
    ['/viajes/VJ-123/conversacion', 'Esta página no existe · AI27'],
  ])('%s → %s', (pathname, esperado) => {
    expect(resolveScreenTitle(pathname)).toBe(esperado);
  });

  it('ignora la diagonal final', () => {
    expect(resolveScreenTitle('/viajes/')).toBe('Historial de Viajes · AI27');
    expect(resolveScreenTitle('/viajes/VJ-123/')).toBe('Viaje VJ-123 · AI27');
  });

  it('«new» es la solicitud, no un viaje con id «new»', () => {
    expect(resolveScreenTitle('/viajes/new')).toBe('Solicitar nuevo servicio · AI27');
  });

  it('decodifica el id del viaje', () => {
    expect(resolveScreenTitle('/viajes/VJ%20%C3%B1')).toBe('Viaje VJ ñ · AI27');
  });

  it('no se rompe con un id mal codificado y lo usa tal cual', () => {
    expect(() => resolveScreenTitle('/viajes/%E0%A4%A')).not.toThrow();
    expect(resolveScreenTitle('/viajes/%E0%A4%A')).toBe('Viaje %E0%A4%A · AI27');
  });

  it('la raíz (que redirige) no tiene nombre propio y usa el título base', () => {
    expect(resolveScreenTitle('/')).toBe(TITULO_SIN_PANTALLA);
    expect(buildScreenTitle(null)).toBe(TITULO_SIN_PANTALLA);
    expect(buildScreenTitle('')).toBe(TITULO_SIN_PANTALLA);
  });
});

describe('resolveScreenIdentity', () => {
  it('es solo la ruta normalizada', () => {
    expect(resolveScreenIdentity('/viajes')).toBe('/viajes');
    expect(resolveScreenIdentity('/viajes/')).toBe('/viajes');
    expect(resolveScreenIdentity('/viajes/VJ-1')).not.toBe(resolveScreenIdentity('/viajes/VJ-2'));
  });
});
