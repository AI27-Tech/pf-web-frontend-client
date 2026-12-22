/*
 * GuardaCaptura: pide confirmar al salir de una pantalla con datos sin enviar y no
 * molesta cuando no hay captura, cuando no hay sesión (el corte ya avisa en el login) o
 * cuando solo cambian los parámetros de la misma pantalla.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import {
  Link,
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router';
import { GuardaCaptura } from '@/app/shell/GuardaCaptura';
import { tokenStore } from '@/lib/api/tokenStore';
import { hayCapturaPendiente, useCapturaPendiente } from '@/lib/capturaPendiente';

function Formulario({ conDatos }: { readonly conDatos: boolean }) {
  useCapturaPendiente(conDatos);
  return <Link to="/viajes">Ir a otra</Link>;
}

async function montar(conDatos: boolean) {
  const raiz = createRootRoute({
    component: () => (
      <>
        <GuardaCaptura />
        <Outlet />
      </>
    ),
  });
  const rutas = [
    createRoute({
      getParentRoute: () => raiz,
      path: '/',
      component: () => <Formulario conDatos={conDatos} />,
    }),
    createRoute({ getParentRoute: () => raiz, path: '/viajes', component: () => <p>Otra</p> }),
  ];
  const router = createRouter({
    routeTree: raiz.addChildren(rutas),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });
  render(<RouterProvider router={router} />);
  await screen.findByText('Ir a otra');
  return router;
}

describe('GuardaCaptura', () => {
  const confirmar = vi.spyOn(window, 'confirm');

  beforeEach(() => {
    confirmar.mockReset();
    tokenStore.set({
      sesionId: 's',
      accessToken: 'a',
      refreshToken: 'r',
      expiraEn: new Date(Date.now() + 60_000).toISOString(),
    });
  });
  afterEach(() => tokenStore.clear());

  it('con datos sin enviar pide confirmar y, si el usuario cancela, se queda', async () => {
    confirmar.mockReturnValue(false);
    const router = await montar(true);
    // La navegación bloqueada no resuelve su promesa: no se espera.
    void router.navigate({ to: '/viajes' });
    await waitFor(() => expect(confirmar).toHaveBeenCalledTimes(1));
    expect(router.state.location.pathname).toBe('/');
  });

  it('con datos sin enviar y confirmación, sale', async () => {
    confirmar.mockReturnValue(true);
    const router = await montar(true);
    await act(() => router.navigate({ to: '/viajes' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/viajes'));
  });

  it('sin cambios no pide confirmación', async () => {
    const router = await montar(false);
    await act(() => router.navigate({ to: '/viajes' }));
    expect(confirmar).not.toHaveBeenCalled();
    expect(router.state.location.pathname).toBe('/viajes');
  });

  it('sin sesión (corte) no bloquea la salida al login', async () => {
    tokenStore.clear();
    const router = await montar(true);
    await act(() => router.navigate({ to: '/viajes' }));
    expect(confirmar).not.toHaveBeenCalled();
    expect(router.state.location.pathname).toBe('/viajes');
  });

  it('el registro se limpia al desmontar la pantalla', async () => {
    const router = await montar(true);
    expect(hayCapturaPendiente()).toBe(true);
    confirmar.mockReturnValue(true);
    await act(() => router.navigate({ to: '/viajes' }));
    await waitFor(() => expect(screen.getByText('Otra')).toBeTruthy());
    expect(hayCapturaPendiente()).toBe(false);
  });
});
