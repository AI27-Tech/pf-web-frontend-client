import { beforeEach, describe, expect, it, vi } from 'vitest';

const CLAVE_ANTERIOR = 'ai27.sesion';

const sesion = {
  sesionId: 'sesion-1',
  accessToken: 'access-1',
  expiraEn: '2099-01-01T00:00:00.000Z',
  refreshToken: 'refresh-1',
};

// Importa el módulo de nuevo para simular una recarga de la página.
async function cargarModulo() {
  vi.resetModules();
  return (await import('@/lib/api/tokenStore')).tokenStore;
}

describe('tokenStore (sesión solo en memoria, DEC-162)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('borra al cargar la sesión que dejó una versión anterior y no la lee', async () => {
    localStorage.setItem(
      CLAVE_ANTERIOR,
      JSON.stringify({
        sesionId: sesion.sesionId,
        accessToken: sesion.accessToken,
        expiraEn: sesion.expiraEn,
      }),
    );

    const store = await cargarModulo();

    expect(localStorage.getItem(CLAVE_ANTERIOR)).toBeNull();
    expect(store.getAccessToken()).toBeNull();
    expect(store.getSession()).toBeNull();
  });

  it('set no escribe en localStorage ni en sessionStorage', async () => {
    const store = await cargarModulo();

    store.set(sesion);

    expect(store.getAccessToken()).toBe('access-1');
    expect(store.getRefreshToken()).toBe('refresh-1');
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('clear vacía la sesión y borra la clave anterior', async () => {
    const store = await cargarModulo();
    store.set(sesion);
    localStorage.setItem(CLAVE_ANTERIOR, '{}');

    store.clear();

    expect(store.getSession()).toBeNull();
    expect(localStorage.getItem(CLAVE_ANTERIOR)).toBeNull();
  });

  it('una recarga pierde la sesión', async () => {
    const antes = await cargarModulo();
    antes.set(sesion);

    const despues = await cargarModulo();

    expect(despues.getSession()).toBeNull();
  });
});
