/*
 * Título de la pestaña y foco al cambiar de pantalla, con un router real en memoria.
 *
 * El árbol repite la forma del portal: raíz con `ScreenAccessibility` y la página
 * inexistente REAL, login con su propio `main`, y un layout privado con `main#contenido`.
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useEffect, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  Link,
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
} from '@tanstack/react-router';
import { ScreenAccessibility, VENTANA_ACCION_MS } from '@/app/shell/ScreenAccessibility';
import { Route as RutaRaiz } from '@/routes/__root';

function Pantalla({ titulo, children }: { readonly titulo: string; readonly children?: unknown }) {
  return (
    <>
      <h1>{titulo}</h1>
      {children as never}
    </>
  );
}

/** Simula el polling del detalle: cambia datos en pantalla sin navegar. */
function ConPolling() {
  const [ticks, setTicks] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTicks((t) => t + 1), 5);
    return () => clearInterval(id);
  }, []);
  return <p data-testid="ticks">{ticks}</p>;
}

/** Carga de `/lenta`: la prueba decide cuándo termina. */
let terminarCargaLenta: () => void = () => {};

function crearRouter(inicial: string) {
  const raiz = createRootRoute({
    component: () => (
      <>
        <ScreenAccessibility />
        <Outlet />
      </>
    ),
    notFoundComponent: RutaRaiz.options.notFoundComponent as () => React.JSX.Element,
  });
  const indice = createRoute({
    getParentRoute: () => raiz,
    path: '/',
    beforeLoad: () => {
      throw redirect({ to: '/viajes' });
    },
  });
  const login = createRoute({
    getParentRoute: () => raiz,
    path: '/login',
    component: () => (
      <main id="contenido">
        <Pantalla titulo="Iniciar sesión" />
      </main>
    ),
  });
  const privada = createRoute({
    getParentRoute: () => raiz,
    id: 'privada',
    component: () => (
      <main id="contenido">
        <nav>
          <Link to="/viajes">Historial</Link>
          <Link to="/viajes/new">Solicitar</Link>
          <Link to="/viajes/$viajeId" params={{ viajeId: 'VJ-1' }}>
            Ver VJ-1
          </Link>
          <Link to="/viajes/$viajeId" params={{ viajeId: 'VJ-2' }}>
            Ver VJ-2
          </Link>
          <Link to={'/lenta' as '/'}>Ir a lenta</Link>
          <Link to={'/sin-ruta' as '/'}>Ruta rota</Link>
        </nav>
        <Outlet />
      </main>
    ),
  });
  const historial = createRoute({
    getParentRoute: () => privada,
    path: '/viajes',
    validateSearch: (s: Record<string, unknown>) => ({
      estado: typeof s['estado'] === 'string' ? s['estado'] : undefined,
    }),
    component: () => (
      <Pantalla titulo="Historial de Viajes">
        <Link to="/viajes" search={{ estado: 'en-transito' }}>
          En tránsito
        </Link>
      </Pantalla>
    ),
  });
  const nueva = createRoute({
    getParentRoute: () => privada,
    path: '/viajes/new',
    component: () => <Pantalla titulo="Solicitar nuevo servicio" />,
  });
  const detalle = createRoute({
    getParentRoute: () => privada,
    path: '/viajes/$viajeId',
    component: () => (
      <Pantalla titulo="Detalle">
        <ConPolling />
      </Pantalla>
    ),
  });
  const lenta = createRoute({
    getParentRoute: () => privada,
    path: '/lenta',
    loader: () =>
      new Promise<void>((resolver) => {
        terminarCargaLenta = resolver;
      }),
    component: () => <Pantalla titulo="Pantalla lenta" />,
  });
  const sinH1 = createRoute({
    getParentRoute: () => privada,
    path: '/configuracion',
    component: () => <p>Sin encabezado</p>,
  });
  const router = createRouter({
    routeTree: raiz.addChildren([
      indice,
      login,
      privada.addChildren([historial, nueva, detalle, lenta, sinH1]),
    ]),
    history: createMemoryHistory({ initialEntries: [inicial] }),
  });
  return router;
}

async function montar(inicial: string) {
  const router = crearRouter(inicial);
  render(<RouterProvider router={router} />);
  await waitFor(() => expect(router.state.status).toBe('idle'));
  await waitFor(() => expect(router.state.resolvedLocation).toBeDefined());
  return router;
}

/** Espera a que corra el `requestAnimationFrame` del foco. */
const siguienteCuadro = () => act(() => new Promise((r) => setTimeout(r, 40)));

beforeEach(() => {
  // jsdom no implementa `scrollTo`; el router lo llama al restaurar el scroll.
  vi.stubGlobal('scrollTo', () => {});
  document.title = '';
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.title = '';
});

describe('título de la pestaña', () => {
  it('sigue la ruta, incluido el detalle con id', async () => {
    const router = await montar('/viajes');
    expect(document.title).toBe('Historial de Viajes · AI27');

    fireEvent.click(screen.getByRole('link', { name: 'Ver VJ-1' }));
    await waitFor(() => expect(document.title).toBe('Viaje VJ-1 · AI27'));

    fireEvent.click(screen.getByRole('link', { name: 'Solicitar' }));
    await waitFor(() => expect(document.title).toBe('Solicitar nuevo servicio · AI27'));

    await act(() => router.navigate({ to: '/login' }));
    await waitFor(() => expect(document.title).toBe('Iniciar sesión · AI27'));
  });

  it('arranca con el título de la ruta en el login', async () => {
    await montar('/login');
    expect(document.title).toBe('Iniciar sesión · AI27');
  });

  it('la página inexistente tiene título propio', async () => {
    await montar('/ruta-que-no-existe');
    await screen.findByText('Esta página no existe');
    expect(document.title).toBe('Esta página no existe · AI27');
  });

  it('un id mal codificado no rompe la pantalla', async () => {
    await montar('/viajes/%E0%A4%A');
    expect(document.title).toBe('Viaje %E0%A4%A · AI27');
  });
});

describe('foco al cambiar de pantalla', () => {
  it('no mueve el foco en la carga inicial ni en la redirección / → /viajes', async () => {
    await montar('/');
    await siguienteCuadro();
    expect(document.title).toBe('Historial de Viajes · AI27');
    expect(document.activeElement).toBe(document.body);
    expect(screen.getByRole('heading', { level: 1 })).not.toHaveFocus();
  });

  it('lleva el foco al h1 cuando la persona navega con un clic', async () => {
    await montar('/viajes');
    fireEvent.click(screen.getByRole('link', { name: 'Solicitar' }));
    const h1 = await screen.findByRole('heading', { name: 'Solicitar nuevo servicio' });
    await waitFor(() => expect(h1).toHaveFocus());
    expect(h1).toHaveAttribute('tabindex', '-1');
  });

  it('lo mismo con el teclado', async () => {
    await montar('/viajes');
    const enlace = screen.getByRole('link', { name: 'Solicitar' });
    fireEvent.keyDown(enlace, { key: 'Enter' });
    fireEvent.click(enlace);
    const h1 = await screen.findByRole('heading', { name: 'Solicitar nuevo servicio' });
    await waitFor(() => expect(h1).toHaveFocus());
  });

  it('lo mueve también con atrás/adelante', async () => {
    const router = await montar('/viajes');
    await act(() => router.navigate({ to: '/viajes/new' }));
    await siguienteCuadro();
    await act(async () => {
      window.dispatchEvent(new PopStateEvent('popstate'));
      router.history.back();
    });
    const h1 = await screen.findByRole('heading', { name: 'Historial de Viajes' });
    await waitFor(() => expect(h1).toHaveFocus());
  });

  it('pasar de un viaje a otro es otra pantalla y mueve el foco', async () => {
    await montar('/viajes/VJ-1');
    fireEvent.click(screen.getByRole('link', { name: 'Ver VJ-2' }));
    await waitFor(() => expect(document.title).toBe('Viaje VJ-2 · AI27'));
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus());
  });

  it('cae al main#contenido cuando la pantalla no tiene h1', async () => {
    const router = await montar('/viajes');
    fireEvent.click(screen.getByRole('link', { name: 'Solicitar' }));
    await siguienteCuadro();
    fireEvent.click(screen.getByRole('navigation'));
    await act(() => router.navigate({ to: '/configuracion' }));
    const main = document.getElementById('contenido') as HTMLElement;
    await waitFor(() => expect(main).toHaveFocus());
    expect(main).toHaveAttribute('tabindex', '-1');
  });

  it('en la página inexistente, el foco cae al contenedor (EmptyState no usa h1)', async () => {
    await montar('/viajes');
    fireEvent.click(screen.getByRole('link', { name: 'Ruta rota' }));
    await screen.findByText('Esta página no existe');
    await waitFor(() => expect(document.getElementById('contenido')).toHaveFocus());
  });

  it('no mueve el foco con el polling del detalle', async () => {
    await montar('/viajes/VJ-1');
    const antes = screen.getByTestId('ticks').textContent;
    const boton = screen.getByRole('link', { name: 'Ver VJ-1' });
    boton.focus();
    await act(() => new Promise((r) => setTimeout(r, 60)));
    expect(screen.getByTestId('ticks').textContent).not.toBe(antes);
    expect(boton).toHaveFocus();
  });

  it('no mueve el foco al cambiar la pestaña o el filtro del historial', async () => {
    await montar('/viajes');
    const filtro = screen.getByRole('link', { name: 'En tránsito' });
    filtro.focus();
    fireEvent.click(filtro);
    await siguienteCuadro();
    expect(filtro).toHaveFocus();
    expect(screen.getByRole('heading', { level: 1 })).not.toHaveFocus();
  });

  it('un clic que no navega vence: una navegación automática posterior no mueve el foco', async () => {
    // Caso del corte de sesión: la persona abrió Ajustes (clic sin navegar) y, mucho
    // después, el router navega solo.
    const router = await montar('/viajes');
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(screen.getByRole('navigation'));
    vi.advanceTimersByTime(VENTANA_ACCION_MS + 1);
    vi.useRealTimers();

    await act(() => router.navigate({ to: '/login' }));
    await siguienteCuadro();
    expect(document.title).toBe('Iniciar sesión · AI27');
    expect(screen.getByRole('heading', { level: 1 })).not.toHaveFocus();
  });

  it('una acción que navega después de esperar a la red (iniciar sesión) sigue moviendo el foco', async () => {
    const router = await montar('/login');
    fireEvent.click(screen.getByRole('main'));
    await siguienteCuadro();

    await act(() => router.navigate({ to: '/viajes' }));
    const h1 = await screen.findByRole('heading', { name: 'Historial de Viajes' });
    await waitFor(() => expect(h1).toHaveFocus());
  });

  it('una navegación en curso conserva la autorización aunque la carga tarde más que la ventana', async () => {
    await montar('/viajes');
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(screen.getByRole('link', { name: 'Ir a lenta' }));
    await vi.advanceTimersByTimeAsync(VENTANA_ACCION_MS + 1);
    vi.useRealTimers();

    await act(async () => terminarCargaLenta());
    const h1 = await screen.findByRole('heading', { name: 'Pantalla lenta' });
    await waitFor(() => expect(h1).toHaveFocus());
  });
});
