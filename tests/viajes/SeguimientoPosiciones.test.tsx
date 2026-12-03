/*
 * Ubicación de la escolta en el seguimiento del cliente (E2-HU-012 V2, DEC-159 #16.12).
 *
 * Cubren los escenarios 6-9 de la HU: dos escoltas con nombre genérico, la etiqueta
 * «Sin actualizar · hace N min» y el mensaje sin posiciones. Leaflet no se renderiza en jsdom:
 * el mapa se sustituye y se afirman las marcas que recibe. Los fixtures tienen forma de contrato.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import type { ViajeSeguimiento } from '@/lib/contracts';
import { estaEnCamino } from '@/features/viajes/posiciones/enCamino';
import { SeguimientoPosiciones } from '@/features/viajes/posiciones/SeguimientoPosiciones';
import {
  antiguedadPosicion,
  etiquetaSinActualizar,
  formatearHoraPosicion,
  textoRumbo,
  textoVelocidad,
} from '@/features/viajes/posiciones/formatoPosicion';
import { ATRIBUCION_INEGI, configMapaBase } from '@/features/viajes/posiciones/configMapaBase';
import { leerCadenciaPolling, POSICIONES_POLLING_MS_DEFECTO } from '@/lib/constants';

const falla = vi.hoisted(() => ({ mapa: false }));
vi.mock('@/features/viajes/posiciones/MapaPosiciones', () => ({
  default: ({ marcas }: { marcas: { etiqueta: string }[] }) => {
    if (falla.mapa) throw new Error('chunk del mapa');
    return <div data-testid="mapa">{marcas.map((m) => m.etiqueta).join('|')}</div>;
  },
}));

type Posiciones = NonNullable<ViajeSeguimiento['posiciones']>;
const haceMin = (min: number) => new Date(Date.now() - min * 60_000).toISOString();

const DOS: [Posiciones[number], Posiciones[number]] = [
  {
    orden: 2,
    lat: 19.4,
    lon: -99.1,
    located_at: haceMin(12),
    velocidad: 0,
    rumbo: -1,
    frescura: 'stale',
  },
  {
    orden: 1,
    lat: 19.5,
    lon: -99.2,
    located_at: haceMin(0.2),
    velocidad: 62,
    rumbo: 45,
    frescura: 'en_vivo',
  },
];

afterEach(() => {
  falla.mapa = false;
  vi.useRealTimers();
});

describe('SeguimientoPosiciones', () => {
  it('dos escoltas: marcas «Escolta 1» y «Escolta 2», sin placas ni ids', async () => {
    render(<SeguimientoPosiciones estado="EN_TRANSITO" posiciones={DOS} />);
    const mapa = await screen.findByTestId('mapa');
    expect(mapa.textContent).toMatch(/^Escolta 1\|Escolta 2 · Sin actualizar/);
    const lista = screen.getByRole('list', { name: 'Posición de cada escolta' });
    expect(within(lista).getAllByRole('listitem')).toHaveLength(2);
    expect(lista.textContent).not.toMatch(/placa|económico|economico|unidad_id|UN-/i);
  });

  it('stale muestra «Sin actualizar · hace N min» y en vivo, «En vivo»', async () => {
    render(<SeguimientoPosiciones estado="EN_TRANSITO" posiciones={DOS} />);
    await screen.findByTestId('mapa');
    const [vivo, stale] = screen.getAllByRole('listitem');
    expect(vivo).toHaveTextContent('En vivo');
    expect(vivo).toHaveTextContent('62 km/h');
    expect(vivo).toHaveTextContent('45°');
    expect(stale).toHaveTextContent('Sin actualizar · hace 12 min');
    expect(stale).toHaveTextContent('0 km/h');
    expect(stale).toHaveTextContent('sin rumbo');
    expect(stale).not.toHaveTextContent('En vivo');
  });

  it.each([[[]], [undefined]])('sin posiciones (%j): mensaje y sin mapa', (posiciones) => {
    render(<SeguimientoPosiciones estado="EN_TRANSITO" posiciones={posiciones} />);
    expect(screen.getByText('Ubicación no disponible por el momento')).toBeInTheDocument();
    expect(screen.queryByTestId('mapa')).not.toBeInTheDocument();
  });

  it('la antigüedad avanza sola con el reloj, sin nuevas posiciones', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    const stale = [{ ...DOS[0], located_at: new Date(Date.now() - 12 * 60_000).toISOString() }];
    render(<SeguimientoPosiciones estado="EN_TRANSITO" posiciones={stale} />);
    expect(await screen.findByRole('listitem')).toHaveTextContent('hace 12 min');
    act(() => {
      vi.advanceTimersByTime(5 * 60_000);
    });
    expect(screen.getByRole('listitem')).toHaveTextContent('hace 17 min');
  });

  it('descarta coordenadas no finitas; si no queda ninguna, «no disponible»', async () => {
    const malas: Posiciones = [
      { ...DOS[0], lat: NaN },
      { ...DOS[1], lon: Infinity },
    ];
    const { rerender } = render(<SeguimientoPosiciones estado="EN_TRANSITO" posiciones={malas} />);
    expect(screen.getByText('Ubicación no disponible por el momento')).toBeInTheDocument();
    expect(screen.queryByTestId('mapa')).not.toBeInTheDocument();
    rerender(
      <SeguimientoPosiciones estado="EN_TRANSITO" posiciones={[{ ...DOS[0], lat: NaN }, DOS[1]]} />,
    );
    expect((await screen.findByTestId('mapa')).textContent).toBe('Escolta 1');
  });

  it('si el mapa falla, muestra «no disponible» y el resto de la tarjeta sigue', async () => {
    falla.mapa = true;
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<SeguimientoPosiciones estado="EN_TRANSITO" posiciones={DOS} />);
    expect(await screen.findByText('Ubicación no disponible por el momento')).toBeInTheDocument();
    expect(screen.getByText('Ubicación de la escolta')).toBeInTheDocument();
    log.mockRestore();
  });

  it('un viaje que no está en camino no pinta nada', () => {
    const { container } = render(<SeguimientoPosiciones estado="APROBADO" posiciones={DOS} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('estaEnCamino', () => {
  it('solo los estados en curso con posiciones', () => {
    expect(estaEnCamino('EN_TRANSITO')).toBe(true);
    expect(estaEnCamino('PATRULLA_EN_CAMINO')).toBe(false);
    expect(estaEnCamino('CERRADO')).toBe(false);
    expect(estaEnCamino(undefined)).toBe(false);
  });
});

describe('formato de una posición', () => {
  it('hora en America/Mexico_City, 24 h: «3 dic 2026, 15:27»', () => {
    expect(formatearHoraPosicion('2026-12-03T21:27:00Z')).toBe('3 dic 2026, 15:27');
  });
  it('antigüedad relativa', () => {
    const ahora = new Date('2026-12-03T21:30:00Z');
    expect(antiguedadPosicion('2026-12-03T21:27:00Z', ahora)).toBe('hace 3 min');
    expect(etiquetaSinActualizar('2026-12-03T21:18:00Z', ahora)).toBe(
      'Sin actualizar · hace 12 min',
    );
  });
  it('velocidad: 0 es valor real; rumbo -1, null o ausente es «sin rumbo»', () => {
    expect(textoVelocidad(0)).toBe('0 km/h');
    expect(textoVelocidad(null)).toBe('sin dato');
    expect(textoRumbo(-1)).toBe('sin rumbo');
    expect(textoRumbo(undefined)).toBe('sin rumbo');
    expect(textoRumbo(0)).toBe('0°');
  });
});

describe('configuración', () => {
  it('mapa base: INEGI WMS por defecto, con su atribución', () => {
    const c = configMapaBase({});
    expect(c.tipo).toBe('wms');
    expect(c.maxZoom).toBe(17);
    expect(c.atribucion).toBe(ATRIBUCION_INEGI);
    expect(c.atribucion).toContain('Fuente:');
    expect(c.atribucion).toContain('Mapa Digital de México v6.1');
    expect(c.atribucion).toContain('terminos_info.pdf');
  });
  it('mapa base: VITE_MAPA_BASE_* sobrescribe; xyz usa OSM', () => {
    expect(configMapaBase({ VITE_MAPA_BASE_URL: ' https://t/{z}/{x}/{y}.png ' }).url).toBe(
      'https://t/{z}/{x}/{y}.png',
    );
    const osm = configMapaBase({ VITE_MAPA_BASE_TIPO: 'xyz' });
    expect(osm.tipo).toBe('xyz');
    expect(osm.atribucion).toContain('OpenStreetMap');
  });
  it('cadencia del polling: defecto 30 s; env válida; inválida cae al defecto', () => {
    expect(POSICIONES_POLLING_MS_DEFECTO).toBe(30_000);
    expect(leerCadenciaPolling(undefined)).toBe(30_000);
    expect(leerCadenciaPolling('10000')).toBe(10_000);
    expect(leerCadenciaPolling('abc')).toBe(30_000);
    expect(leerCadenciaPolling('100')).toBe(30_000);
  });
});
