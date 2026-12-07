/*
 * HistorialViajesTable: la tabla del Historial, en su versión mínima apegada al
 * contrato `ViajeResumen` ({id, estado, origen}). Folio/Fecha, Ruta, Vehículo y
 * Reporte de Seguridad se retiraron con el recorte al contrato
 * (ver docs/decisiones/2026-recorte-al-contrato-bff.md).
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EstadoViaje, type ViajeResumen } from '@/lib/contracts';
import {
  HISTORIAL_PAGE_SIZE,
  HistorialViajesTable,
} from '@/features/viajes/historial/HistorialViajesTable';
import { renderConRouter } from '../support/router';

const tabla = (): Promise<HTMLElement> => screen.findByRole('table');

/*
 * Las pestañas por estado navegan: al elegir una se llama a `navigate({ to: '/viajes', search })`.
 * Se sustituye solo `useNavigate` por un doble para capturar esa navegacion, y se deja
 * el resto del router real (lo necesita el `Link` del ID). Asi se afirma el COMPORTAMIENTO
 * —a donde navega y con que search param— sin montar la ruta real ni su loader.
 */
const navigateMock = vi.fn();
vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>();
  return { ...actual, useNavigate: () => navigateMock };
});

/** Pestaña por su nombre accesible: etiqueta y conteo, p. ej. "En tránsito 2". */
function pestana(nombre: string): HTMLElement {
  return screen.getByRole('tab', { name: nombre });
}

function muchosViajes(total: number): readonly ViajeResumen[] {
  return Array.from({ length: total }, (_, i) => viaje(i + 1, EstadoViaje.EnTransito));
}

function viaje(indice: number, estado: EstadoViaje): ViajeResumen {
  return {
    id: `viaje-${indice}`,
    estado,
    origen: `Origen ${indice}`,
  };
}
const viajes: readonly ViajeResumen[] = [
  viaje(1, EstadoViaje.EnTransito),
  viaje(2, EstadoViaje.Cancelado),
  viaje(3, EstadoViaje.Cerrado),
  viaje(4, EstadoViaje.EnTransito),
  viaje(5, EstadoViaje.Cerrado),
  viaje(6, EstadoViaje.Solicitado),
];

describe('HistorialViajesTable', () => {
  it('pinta las cabeceras: las del contrato, las provisionales y "Incidencias"', async () => {
    renderConRouter(<HistorialViajesTable viajes={viajes} />);
    await screen.findByRole('table');

    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toStrictEqual([
      'ID',
      'Origen',
      'Destino',
      'Tracto',
      'Fecha del servicio',
      'Estado',
      'Incidencias',
    ]);
  });

  it('el ID enlaza al detalle del viaje', async () => {
    renderConRouter(<HistorialViajesTable viajes={viajes} />);

    const enlace = await screen.findByRole('link', { name: 'viaje-1' });
    expect(enlace).toHaveAttribute('href', '/viajes/viaje-1');
  });

  it('toda la fila es clicable: navega al detalle conservando el filtro', async () => {
    navigateMock.mockReset();
    renderConRouter(<HistorialViajesTable viajes={viajes} estado="entregado" />);
    const fila = (await within(await tabla()).findByText('Origen 3')).closest('tr');
    expect(fila).not.toBeNull();
    await userEvent.click(fila!);
    expect(navigateMock).toHaveBeenCalledWith({
      to: '/viajes/$viajeId',
      params: { viajeId: 'viaje-3' },
      search: { estado: 'entregado' },
    });
  });

  it('un viaje cancelado se distingue por su senal de estado "alert"', async () => {
    renderConRouter(<HistorialViajesTable viajes={viajes} />);

    const filaCancelada = (await screen.findByRole('link', { name: 'viaje-2' })).closest('tr');
    const badge = filaCancelada?.querySelector('span[class*="_badge_"]');
    expect(badge?.className).toContain('alert');
  });

  it('con pocos viajes (6) caben en una sola pagina y la paginacion sigue visible', async () => {
    renderConRouter(<HistorialViajesTable viajes={viajes} />);
    await screen.findByRole('table');

    expect(screen.getAllByRole('link', { name: /^viaje-/ })).toHaveLength(6);
    // El conteo y las paginas se ven siempre, tambien con una sola pagina.
    const paginacion = screen.getByRole('navigation', { name: 'Pagination' });
    expect(paginacion).toHaveTextContent('1–6 of 6');
    expect(within(paginacion).getByRole('button', { name: 'Page 1' })).toBeInTheDocument();
  });

  it('una pestaña sin viajes no tiene nada que contar: se oculta la paginacion', async () => {
    renderConRouter(<HistorialViajesTable viajes={viajes} estado="confirmado" />);
    expect(await screen.findAllByText('Sin resultados')).not.toHaveLength(0);

    expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument();
  });

  it('sin viajes muestra un vacio explicativo en lugar de una tabla vacia', async () => {
    renderConRouter(<HistorialViajesTable viajes={[]} />);

    expect(await screen.findByText('No hay viajes en el historial')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});

/*
 * Tamaño de página: la lista crece hasta 10 viajes y, a partir del 11, se pagina.
 */
describe('HistorialViajesTable · crece hasta 10 y despues pagina', () => {
  it('el tamano de pagina es 10', () => {
    expect(HISTORIAL_PAGE_SIZE).toBe(10);
  });

  it('con exactamente 10 viajes caben todos en una pagina: "1–10 of 10"', async () => {
    renderConRouter(<HistorialViajesTable viajes={muchosViajes(10)} />);
    await screen.findByRole('table');

    expect(screen.getAllByRole('link', { name: /^viaje-/ })).toHaveLength(10);
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toHaveTextContent('1–10 of 10');
    // Una sola pagina: no hay a donde avanzar.
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
  });

  it('con 11 viajes aparece la segunda pagina: 10 en la primera y 1 en la segunda', async () => {
    renderConRouter(<HistorialViajesTable viajes={muchosViajes(11)} />);
    await screen.findByRole('table');

    expect(screen.getByRole('navigation', { name: 'Pagination' })).toHaveTextContent('1–10 of 11');
    expect(screen.getAllByRole('link', { name: /^viaje-/ })).toHaveLength(10);
    expect(screen.queryByRole('link', { name: 'viaje-11' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled();

    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));

    expect(screen.getByRole('navigation', { name: 'Pagination' })).toHaveTextContent('11–11 of 11');
    expect(screen.getAllByRole('link', { name: /^viaje-/ })).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'viaje-11' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'viaje-1' })).not.toBeInTheDocument();
  });

  it('con 21 viajes hay tres paginas (10, 10 y 1) y se puede volver', async () => {
    renderConRouter(<HistorialViajesTable viajes={muchosViajes(21)} />);
    await screen.findByRole('table');

    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toHaveTextContent('11–20 of 21');
    expect(screen.getAllByRole('link', { name: /^viaje-/ })).toHaveLength(10);

    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toHaveTextContent('21–21 of 21');
    expect(screen.getAllByRole('link', { name: /^viaje-/ })).toHaveLength(1);

    await userEvent.click(screen.getByRole('button', { name: 'Previous page' }));
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toHaveTextContent('11–20 of 21');
  });

  it('cambiar de pestaña vuelve a la primera pagina', async () => {
    renderConRouter(<HistorialViajesTable viajes={muchosViajes(21)} />);
    await screen.findByRole('table');
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toHaveTextContent('11–20 of 21');

    await userEvent.click(pestana('En tránsito 21'));

    expect(screen.getByRole('navigation', { name: 'Pagination' })).toHaveTextContent('1–10 of 21');
  });
});

/*
 * Columnas provisionales (brecha contractual): Destino, Tracto y Fecha del servicio se pintan
 * cuando el viaje las trae y muestran "—" cuando no (el listado real aún no las publica).
 */
describe('HistorialViajesTable · columnas provisionales', () => {
  it('pinta destino, tracto y fecha del servicio cuando el viaje los trae', async () => {
    const completo: ViajeResumen = {
      ...viaje(1, EstadoViaje.EnTransito),
      destino: 'Monterrey · Apodaca',
      tracto: { economico: 'T-1021', placas: '84-AF-2K' },
      fecha_hora_servicio: '2026-09-07T08:30:00Z',
    };
    renderConRouter(<HistorialViajesTable viajes={[completo]} />);
    await screen.findByRole('table');

    const fila = screen.getAllByRole('row')[1] as HTMLElement;
    expect(within(fila).getByText('Monterrey · Apodaca')).toBeInTheDocument();
    expect(within(fila).getByText('T-1021 · 84-AF-2K')).toBeInTheDocument();
    // El formato exacto depende de la zona horaria de quien corre la prueba: se afirma el año.
    expect(within(fila).getByText(/2026/)).toBeInTheDocument();
  });

  it('muestra "—" en las tres columnas cuando el viaje no las trae', async () => {
    renderConRouter(<HistorialViajesTable viajes={[viaje(1, EstadoViaje.EnTransito)]} />);
    await screen.findByRole('table');

    const fila = screen.getAllByRole('row')[1] as HTMLElement;
    expect(within(fila).getAllByText('Sin dato')).toHaveLength(3);
  });

  it('con solo placas, el tracto muestra las placas', async () => {
    renderConRouter(
      <HistorialViajesTable
        viajes={[{ ...viaje(1, EstadoViaje.EnTransito), tracto: { placas: '84-AF-2K' } }]}
      />,
    );
    await screen.findByRole('table');

    expect(within(screen.getByRole('table')).getByText('84-AF-2K')).toBeInTheDocument();
  });
});

/*
 * Pestañas por estado: "Todos" y los cuatro pasos del timeline del detalle. Cada paso
 * agrupa varios estados del contrato (ver `pasosViaje.ts`); cancelados y rechazos solo
 * entran en "Todos". La pestaña activa viaja en el search param `estado`.
 */
describe('HistorialViajesTable · pestañas por estado', () => {
  beforeEach(() => {
    navigateMock.mockReset();
  });

  it('muestra Todos y los cuatro pasos del timeline, en ese orden, con su conteo', async () => {
    renderConRouter(<HistorialViajesTable viajes={viajes} />);
    await screen.findByRole('table');

    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toStrictEqual([
      'Todos 6',
      'Solicitado 1',
      'Confirmado 0',
      'En tránsito 2',
      'Entregado 2',
    ]);
  });

  it('un paso agrupa varios estados del contrato: APROBADO cuenta en Solicitado y EN_DESCARGA en En tránsito', async () => {
    renderConRouter(
      <HistorialViajesTable
        viajes={[
          viaje(1, EstadoViaje.Solicitado),
          viaje(2, EstadoViaje.Aprobado),
          viaje(3, EstadoViaje.Asignado),
          viaje(4, EstadoViaje.EnDescarga),
          viaje(5, EstadoViaje.EnTransito),
        ]}
      />,
    );
    await screen.findByRole('table');

    expect(pestana('Solicitado 2')).toBeInTheDocument();
    expect(pestana('Confirmado 1')).toBeInTheDocument();
    expect(pestana('En tránsito 2')).toBeInTheDocument();
    expect(pestana('Entregado 0')).toBeInTheDocument();
  });

  it('cancelados y rechazos no tienen pestaña: cuentan solo en Todos', async () => {
    renderConRouter(
      <HistorialViajesTable
        viajes={[
          viaje(1, EstadoViaje.Cancelado),
          viaje(2, EstadoViaje.RechazadoPorCliente),
          viaje(3, EstadoViaje.RechazadoPorAi27),
        ]}
      />,
    );
    await screen.findByRole('table');

    expect(pestana('Todos 3')).toBeInTheDocument();
    for (const nombre of ['Solicitado 0', 'Confirmado 0', 'En tránsito 0', 'Entregado 0']) {
      expect(pestana(nombre)).toBeInTheDocument();
    }
  });

  it('sin pestaña activa se ven todos los viajes y "Todos" está seleccionada', async () => {
    renderConRouter(<HistorialViajesTable viajes={viajes} />);
    await screen.findByRole('table');

    expect(pestana('Todos 6')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByRole('link', { name: /^viaje-/ })).toHaveLength(6);
  });

  it('la pestaña activa del prop filtra las filas, sin estado local', async () => {
    renderConRouter(<HistorialViajesTable viajes={viajes} estado="entregado" />);
    await screen.findByRole('table');

    expect(pestana('Entregado 2')).toHaveAttribute('aria-selected', 'true');
    expect(pestana('Todos 6')).toHaveAttribute('aria-selected', 'false');
    // Solo CERRADO (viaje-3 y viaje-5): ni los en curso ni el cancelado.
    expect(
      screen.getAllByRole('link', { name: /^viaje-/ }).map((a) => a.textContent),
    ).toStrictEqual(['viaje-3', 'viaje-5']);
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toHaveTextContent('1–2 of 2');
  });

  it('elegir un paso navega a /viajes con su clave como search param', async () => {
    renderConRouter(<HistorialViajesTable viajes={viajes} />);
    await screen.findByRole('table');

    await userEvent.click(pestana('En tránsito 2'));

    // `resetScroll: false`: cambiar de pestaña filtra la misma lista y no debe subir la página.
    expect(navigateMock).toHaveBeenCalledWith({
      to: '/viajes',
      search: { estado: 'en-transito' },
      resetScroll: false,
    });
  });

  it('elegir "Todos" navega sin search param', async () => {
    renderConRouter(<HistorialViajesTable viajes={viajes} estado="entregado" />);
    await screen.findByRole('table');

    await userEvent.click(pestana('Todos 6'));

    expect(navigateMock).toHaveBeenCalledWith({ to: '/viajes', search: {}, resetScroll: false });
  });

  it('una pestaña sin coincidencias conserva las pestañas para poder volver a "Todos"', async () => {
    renderConRouter(<HistorialViajesTable viajes={viajes} estado="confirmado" />);

    expect(await screen.findAllByText('Sin resultados')).not.toHaveLength(0);
    expect(pestana('Todos 6')).toBeInTheDocument();
  });

  it('las flechas mueven el foco entre pestañas (activación manual) y solo la activa es tabulable', async () => {
    renderConRouter(<HistorialViajesTable viajes={viajes} />);
    await screen.findByRole('table');

    expect(pestana('Todos 6')).toHaveAttribute('tabindex', '0');
    expect(pestana('Solicitado 1')).toHaveAttribute('tabindex', '-1');

    pestana('Todos 6').focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(pestana('Solicitado 1')).toHaveFocus();
    await userEvent.keyboard('{End}');
    expect(pestana('Entregado 2')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(pestana('Todos 6')).toHaveFocus();
    // Mover el foco no navega: solo Enter/Espacio/clic activan.
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it('el panel está enlazado a la pestaña activa', async () => {
    renderConRouter(<HistorialViajesTable viajes={viajes} estado="entregado" />);
    await screen.findByRole('table');

    expect(screen.getByRole('tabpanel', { name: 'Entregado 2' })).toBeInTheDocument();
  });
});

/*
 * Lo que el contrato NO soporta no se pinta ni se cablea.
 */
describe('HistorialViajesTable · controles sin contrato (deshabilitados y honestos)', () => {
  it('no renderiza el rango de fechas: el contrato no lo soporta', async () => {
    renderConRouter(<HistorialViajesTable viajes={viajes} />);
    await screen.findByRole('table');

    expect(screen.queryByRole('group', { name: 'Rango de fechas' })).not.toBeInTheDocument();
    expect(screen.queryByText(/Rango de fechas/i)).not.toBeInTheDocument();
  });

  it('solo ofrece el buscador por ID: el contrato no busca por texto, se filtra en el cliente', async () => {
    renderConRouter(<HistorialViajesTable viajes={viajes} />);
    await screen.findByRole('table');

    expect(screen.getAllByRole('searchbox').map((c) => c.getAttribute('aria-label'))).toStrictEqual(
      ['Buscar viaje por ID'],
    );

    await userEvent.type(screen.getByRole('searchbox'), 'VIAJE-3');

    // Contiene y no distingue mayúsculas; los conteos de las pestañas siguen la búsqueda.
    expect(
      screen.getAllByRole('link', { name: /^viaje-/ }).map((a) => a.textContent),
    ).toStrictEqual(['viaje-3']);
    expect(pestana('Todos 1')).toBeInTheDocument();
  });

  it('no añade un boton de accion: el cambio de pestaña navega al instante', async () => {
    renderConRouter(<HistorialViajesTable viajes={viajes} />);
    await screen.findByRole('table');

    expect(screen.queryByRole('button', { name: 'Filtrar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Exportar CSV' })).not.toBeInTheDocument();
  });
});
