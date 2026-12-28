/*
 * ViajeDetailSection: la vista CURADA de incidencias del viaje para el cliente (E9-T6,
 * AI27-93).
 *
 * Qué se prueba aquí:
 *   - Los cinco estados obligatorios del ticket: sin incidencias; una en atención; una
 *     resuelta; varias; una con impacto en el ETA.
 *   - La INVARIANTE DE SEGURIDAD (DEC-006): dado un seguimiento con incidencias, el DOM
 *     nunca contiene un nombre técnico interno del catálogo (p. ej. "Asalto o Robo"). El
 *     cliente solo ve las cinco categorías curadas. El mapeo tipo interno → categoría
 *     vive en el bff (internal/tracking/incidencias.go), nunca en el portal.
 *
 * Los fixtures tienen forma de contrato: `ViajeSeguimiento` / `IncidenciaCurada` del
 * barrel @/lib/contracts, que reexporta los tipos generados del contrato bff. No se
 * fabrica una forma propia del portal.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { EmergenciaCliente, IncidenciaCurada, ViajeSeguimiento } from '@/lib/contracts';
import { activarEmergencia, listEmergencias } from '@/lib/api/emergencias';
import { listViajes } from '@/lib/api/viajes';
import { ViajeDetailSection } from '@/features/viajes/ViajeDetailSection';
import { renderConRouter } from '../support/router';
import { ETIQUETA_AI27 } from '@/features/conversacion/mensajeria';

async function render(ui: React.ReactElement): Promise<void> {
  renderConRouter(ui);
  await screen.findByRole('heading', { level: 1 });
}

function tarjetaIncidencias(): HTMLElement {
  return screen.getByRole('region', { name: 'Incidencias' });
}

/*
 * El detalle pide los casos de emergencia al `bff`: se sustituye la API.
 */
vi.mock('@/lib/api/emergencias', () => ({
  listEmergencias: vi.fn().mockResolvedValue({ emergencia_activa: false, casos: [] }),
  activarEmergencia: vi.fn(),
}));

// El detalle no debe leer el listado: `listViajes` es un espía para comprobarlo.
vi.mock('@/lib/api/viajes', async () => {
  const real = await vi.importActual<typeof import('@/lib/api/viajes')>('@/lib/api/viajes');
  return { ...real, listViajes: vi.fn().mockResolvedValue([]) };
});

const mensajes = vi.hoisted(() => ({ lista: [] as unknown[] }));
vi.mock('@/lib/api/conversacion', async () => {
  const real =
    await vi.importActual<typeof import('@/lib/api/conversacion')>('@/lib/api/conversacion');
  return {
    ...real,
    obtenerConversacionViaje: vi
      .fn()
      .mockResolvedValue({ viaje_id: 'viaje-1', estado: 'abierta', atendida: true }),
    listarMensajesViaje: vi.fn(() => Promise.resolve({ items: mensajes.lista, hayMas: false })),
    enviarMensajeViaje: vi.fn(),
  };
});

/**
 * Las cinco categorías CURADAS que el cliente puede ver (DEC-006). Es la tabla cerrada
 * que el bff produce; el portal solo las muestra.
 */
const CATEGORIAS_CURADAS = {
  seguridad: 'Incidencia de seguridad',
  accidente: 'Accidente/percance',
  falla: 'Falla mecánica/de equipo',
  retraso: 'Retraso/desvío en ruta',
  perdidaContacto: 'Pérdida de contacto',
} as const;

/**
 * Nombres TÉCNICOS internos del catálogo de estatus operativos. El cliente NO debe
 * verlos jamás: son justo los términos que el mapeo del bff traduce a categoría. Si
 * alguno aparece en el DOM, el portal filtró el tipo interno y DEC-006 se rompió.
 */
const NOMBRES_TECNICOS_INTERNOS = [
  'Asalto o Robo',
  'Intercepción de custodia',
  'Abandono de custodia',
  'Sabotaje GPS',
  'Retiro de GPS',
  'Rompimiento de Convoy',
  'Accidente Del Transporte Por Volcadura',
  'Percance Automovilístico',
  'Falla Mecánica',
  'Bloqueo Carretero',
  'Desvió de Ruta',
  'Custodia no responde al teléfono',
];

/** Construye un ViajeSeguimiento con la forma del contrato y las incidencias dadas. */
function seguimiento(incidencias: readonly IncidenciaCurada[]): ViajeSeguimiento {
  return {
    id: 'viaje-1',
    hito: { estado: 'EN_TRANSITO', etiqueta: 'En tránsito' },
    eta: { valor: '2026-10-23T18:00:00Z', obsoleto: false },
    incidencias: [...incidencias],
  };
}

/** Igual que `seguimiento`, pero deja fijar la forma del ETA (presente/obsoleto/ausente). */
function seguimientoConEta(eta: NonNullable<ViajeSeguimiento['eta']> | null): ViajeSeguimiento {
  return {
    id: 'viaje-1',
    hito: { estado: 'EN_TRANSITO', etiqueta: 'En tránsito' },
    eta,
    incidencias: [],
  };
}

describe('ViajeDetailSection — incidencias curadas (E9-T6)', () => {
  it('sin incidencias: muestra el estado vacío y ninguna entrada', async () => {
    await render(<ViajeDetailSection viaje={seguimiento([])} />);

    // Se espera a la lista de emergencias.
    expect(await screen.findByText('Sin incidencias reportadas.')).toBeInTheDocument();
    expect(within(tarjetaIncidencias()).queryByRole('list')).not.toBeInTheDocument();
  });

  it('una incidencia en atención: muestra categoría, estado "En atención" y fecha', async () => {
    await render(
      <ViajeDetailSection
        viaje={seguimiento([
          {
            categoria: CATEGORIAS_CURADAS.seguridad,
            estado: 'en_atencion',
            marca_tiempo: '2026-10-23T15:30:00Z',
          },
        ])}
      />,
    );

    const items = within(tarjetaIncidencias()).getAllByRole('listitem');
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent(CATEGORIAS_CURADAS.seguridad);
    expect(items[0]).toHaveTextContent('En atención');
    expect(items[0]).not.toHaveTextContent('Resuelta');
  });

  it('una incidencia resuelta: traduce el estado a "Resuelta"', async () => {
    await render(
      <ViajeDetailSection
        viaje={seguimiento([
          {
            categoria: CATEGORIAS_CURADAS.falla,
            estado: 'resuelta',
            marca_tiempo: '2026-10-23T16:00:00Z',
          },
        ])}
      />,
    );

    const item = within(tarjetaIncidencias()).getByRole('listitem');
    expect(item).toHaveTextContent(CATEGORIAS_CURADAS.falla);
    expect(item).toHaveTextContent('Resuelta');
    expect(item).not.toHaveTextContent('En atención');
  });

  it('varias incidencias: renderiza una entrada por cada una, en orden', async () => {
    await render(
      <ViajeDetailSection
        viaje={seguimiento([
          {
            categoria: CATEGORIAS_CURADAS.seguridad,
            estado: 'en_atencion',
            marca_tiempo: '2026-10-23T15:30:00Z',
          },
          {
            categoria: CATEGORIAS_CURADAS.retraso,
            estado: 'resuelta',
            marca_tiempo: '2026-10-23T16:45:00Z',
          },
          {
            categoria: CATEGORIAS_CURADAS.perdidaContacto,
            estado: 'en_atencion',
            marca_tiempo: '2026-10-23T17:10:00Z',
          },
        ])}
      />,
    );

    const items = within(tarjetaIncidencias()).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent(CATEGORIAS_CURADAS.seguridad);
    expect(items[1]).toHaveTextContent(CATEGORIAS_CURADAS.retraso);
    expect(items[2]).toHaveTextContent(CATEGORIAS_CURADAS.perdidaContacto);
  });

  it('incidencia con impacto en el ETA: muestra el impacto cuando el contrato lo trae', async () => {
    await render(
      <ViajeDetailSection
        viaje={seguimiento([
          {
            categoria: CATEGORIAS_CURADAS.retraso,
            estado: 'en_atencion',
            marca_tiempo: '2026-10-23T15:30:00Z',
            impacto_eta: '+45 min',
          },
        ])}
      />,
    );

    const item = within(tarjetaIncidencias()).getByRole('listitem');
    expect(item).toHaveTextContent('Impacto en el ETA: +45 min');
  });

  it('impacto_eta null o ausente: no pinta la línea de impacto ni texto de relleno', async () => {
    await render(
      <ViajeDetailSection
        viaje={seguimiento([
          {
            categoria: CATEGORIAS_CURADAS.seguridad,
            estado: 'en_atencion',
            marca_tiempo: '2026-10-23T15:30:00Z',
            impacto_eta: null,
          },
          {
            categoria: CATEGORIAS_CURADAS.falla,
            estado: 'resuelta',
            marca_tiempo: '2026-10-23T16:00:00Z',
          },
        ])}
      />,
    );

    expect(screen.queryByText(/Impacto en el ETA/i)).not.toBeInTheDocument();
  });

  it('invariante de seguridad (DEC-006): nunca filtra el tipo técnico interno', async () => {
    // Un seguimiento con incidencias de las cinco categorías curadas. Pase lo que pase,
    // el DOM no debe contener ningún nombre técnico del catálogo interno.
    await render(
      <ViajeDetailSection
        viaje={seguimiento([
          {
            categoria: CATEGORIAS_CURADAS.seguridad,
            estado: 'en_atencion',
            marca_tiempo: '2026-10-23T15:30:00Z',
            impacto_eta: '+30 min',
          },
          {
            categoria: CATEGORIAS_CURADAS.accidente,
            estado: 'resuelta',
            marca_tiempo: '2026-10-23T16:00:00Z',
          },
          {
            categoria: CATEGORIAS_CURADAS.falla,
            estado: 'en_atencion',
            marca_tiempo: '2026-10-23T16:30:00Z',
          },
          {
            categoria: CATEGORIAS_CURADAS.retraso,
            estado: 'resuelta',
            marca_tiempo: '2026-10-23T17:00:00Z',
          },
          {
            categoria: CATEGORIAS_CURADAS.perdidaContacto,
            estado: 'en_atencion',
            marca_tiempo: '2026-10-23T17:30:00Z',
          },
        ])}
      />,
    );

    const lista = within(tarjetaIncidencias()).getByRole('list');
    const textoVisible = lista.textContent ?? '';

    for (const tecnico of NOMBRES_TECNICOS_INTERNOS) {
      expect(textoVisible).not.toContain(tecnico);
    }

    // Y lo que sí aparece son las cinco categorías curadas.
    for (const categoria of Object.values(CATEGORIAS_CURADAS)) {
      expect(
        within(lista).getByText(new RegExp(categoria.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'))),
      ).toBeInTheDocument();
    }
  });
});

/*
 * Frescura del ETA estimado (E9-T5, AI27-24).
 *
 * El seguimiento V1 muestra el ETA como ESTIMADO, no en vivo (ADR 20/27): lo fija el
 * monitorista a mano. Su frescura viaja en el propio contrato —`eta.obsoleto`— y la
 * vista la refleja en tres variantes: presente al día, presente pero obsoleto (se
 * marca, no se oculta), y ausente (sin ETA). El polling de E9-T5 solo cambia cada
 * cuánto llega este dato; la forma de pintarlo es la que se fija aquí.
 */
describe('ViajeDetailSection — frescura del ETA (E9-T5)', () => {
  it('ETA presente y al día: muestra la fecha sin la marca de obsolescencia', async () => {
    await render(
      <ViajeDetailSection
        viaje={seguimientoConEta({ valor: '2026-10-23T18:00:00Z', obsoleto: false })}
      />,
    );

    const grupo = screen.getByText('ETA estimado').closest('div') as HTMLElement;
    expect(within(grupo).queryByText('Obsoleto')).not.toBeInTheDocument();
    expect(within(grupo).queryByText('Sin ETA')).not.toBeInTheDocument();
  });

  it('ETA presente pero obsoleto: conserva la fecha y añade la marca "Obsoleto"', async () => {
    await render(
      <ViajeDetailSection
        viaje={seguimientoConEta({ valor: '2026-10-23T18:00:00Z', obsoleto: true })}
      />,
    );

    const grupo = screen.getByText('ETA estimado').closest('div') as HTMLElement;
    // No se oculta el dato viejo: se etiqueta. Esa es la invariante de ADR 20/27.
    expect(within(grupo).getByText('Obsoleto')).toBeInTheDocument();
    expect(within(grupo).queryByText('Sin ETA')).not.toBeInTheDocument();
  });

  it('ETA ausente (null): muestra "Sin ETA" y no inventa marca ni posición', async () => {
    await render(<ViajeDetailSection viaje={seguimientoConEta(null)} />);

    const grupo = screen.getByText('ETA estimado').closest('div') as HTMLElement;
    expect(within(grupo).getByText('Sin ETA')).toBeInTheDocument();
    expect(within(grupo).queryByText('Obsoleto')).not.toBeInTheDocument();
  });
});

/*
 * Estructura del seguimiento: recorrido en cuatro pasos, tarjetas de hito y ETA, aviso de
 * emergencia activa.
 */
function seguimientoEnEstado(estado: string): ViajeSeguimiento {
  return {
    id: 'viaje-1',
    hito: { estado, etiqueta: 'Hito de prueba' },
    eta: null,
    incidencias: [],
  };
}

describe('ViajeDetailSection — recorrido del viaje', () => {
  const recorrido = (): HTMLElement => screen.getByRole('list', { name: 'Progreso del viaje' });

  it('pinta los cuatro pasos y marca el actual con aria-current', async () => {
    await render(<ViajeDetailSection viaje={seguimientoEnEstado('EN_TRANSITO')} />);
    const pasos = within(recorrido()).getAllByRole('listitem');
    expect(pasos).toHaveLength(4);
    ['Solicitado', 'Confirmado', 'En tránsito', 'Entregado'].forEach((nombre, i) =>
      expect(pasos[i]).toHaveTextContent(nombre),
    );
    const actual = recorrido().querySelector('[aria-current="step"]');
    expect(actual).toHaveTextContent('En tránsito');
    expect(actual).toHaveTextContent('En curso');
    expect(pasos[0]).toHaveTextContent('Completado');
    expect(pasos[3]).toHaveTextContent('Pendiente');
  });

  it('un viaje cancelado no pinta el recorrido', async () => {
    await render(<ViajeDetailSection viaje={seguimientoEnEstado('CANCELADO_POR_CLIENTE')} />);
    expect(screen.queryByRole('list', { name: 'Progreso del viaje' })).not.toBeInTheDocument();
  });

  it('un viaje cerrado muestra todos los pasos completados y ninguno en curso', async () => {
    await render(<ViajeDetailSection viaje={seguimientoEnEstado('CERRADO')} />);
    expect(recorrido().querySelector('[aria-current="step"]')).toBeNull();
    expect(within(recorrido()).getAllByText('Completado')).toHaveLength(4);
  });
});

describe('ViajeDetailSection — hito y ETA', () => {
  it('muestra el hito actual con su etiqueta', async () => {
    await render(<ViajeDetailSection viaje={seguimientoEnEstado('APROBADO')} />);

    expect(screen.getByText('Hito actual')).toBeInTheDocument();
    expect(screen.getByText('Hito de prueba')).toBeInTheDocument();
  });

  it('sin etiqueta de hito no inventa la tarjeta', async () => {
    const viaje: ViajeSeguimiento = {
      id: 'viaje-1',
      hito: { estado: 'APROBADO' },
      eta: null,
      incidencias: [],
    };
    await render(<ViajeDetailSection viaje={viaje} />);

    expect(screen.queryByText('Hito actual')).not.toBeInTheDocument();
  });
});

const SEGUIMIENTO_COMPLETO: ViajeSeguimiento = {
  ...seguimientoEnEstado('EN_TRANSITO'),
  origen: 'CDMX · Vallejo',
  destinos: [{ nombre: 'Monterrey · Apodaca', fecha_cita: '2026-09-07T20:00:00Z' }],
  fecha_hora_servicio: '2026-09-07T08:30:00Z',
  tracto: { economico: 'T-1021', placas: '84-AF-2K' },
};

describe('ViajeDetailSection — Detalles', () => {
  const tarjetaDetalles = (): HTMLElement =>
    screen.getByRole('heading', { name: 'Detalles' }).closest('[data-variant]') as HTMLElement;

  it('muestra origen, destinos con su cita y fecha del servicio de ViajeSeguimiento, junto al hito y al ETA', async () => {
    await render(<ViajeDetailSection viaje={SEGUIMIENTO_COMPLETO} />);

    const tarjeta = tarjetaDetalles();
    expect(within(tarjeta).getByText('CDMX · Vallejo')).toBeInTheDocument();
    expect(within(tarjeta).getByText('Monterrey · Apodaca')).toBeInTheDocument();
    expect(within(tarjeta).getByText(/Cita: 7 sep 2026/)).toBeInTheDocument();
    expect(within(tarjeta).getByText(/^7 sep 2026/)).toBeInTheDocument();
    expect(within(tarjeta).getByText('Hito actual')).toBeInTheDocument();
    expect(within(tarjeta).getByText('ETA estimado')).toBeInTheDocument();
  });

  it('con varios destinos los lista en el orden de las paradas y omite la cita ausente o null', async () => {
    await render(
      <ViajeDetailSection
        viaje={{
          ...SEGUIMIENTO_COMPLETO,
          destinos: [
            { nombre: 'Saltillo', fecha_cita: null },
            { nombre: 'Monterrey' },
            { nombre: 'Laredo', fecha_cita: '2026-09-08T15:00:00Z' },
          ],
        }}
      />,
    );

    const paradas = within(tarjetaDetalles()).getAllByRole('listitem');
    expect(paradas.map((p) => p.firstElementChild?.textContent)).toEqual([
      'Saltillo',
      'Monterrey',
      'Laredo',
    ]);
    expect(paradas[0]).not.toHaveTextContent('Cita');
    expect(paradas[1]).not.toHaveTextContent('Cita');
    expect(paradas[2]).toHaveTextContent(/Cita: 8 sep 2026/);
  });

  it('pinta las seis etiquetas en el orden de la ruta: origen, destino, tracto, fecha, hito y ETA', async () => {
    await render(<ViajeDetailSection viaje={SEGUIMIENTO_COMPLETO} />);

    const etiquetas = within(tarjetaDetalles())
      .getAllByRole('term')
      .map((t) => t.textContent);
    expect(etiquetas).toEqual([
      'Origen',
      'Destino',
      'Tracto',
      'Fecha del servicio',
      'Hito actual',
      'ETA estimado',
    ]);
  });

  it('el id y el estado no se repiten dentro de Detalles: ya van en el encabezado', async () => {
    await render(<ViajeDetailSection viaje={SEGUIMIENTO_COMPLETO} />);

    const etiquetas = within(tarjetaDetalles())
      .getAllByRole('term')
      .map((t) => t.textContent);
    expect(etiquetas).not.toContain('ID');
    expect(etiquetas).not.toContain('Estado');
    expect(etiquetas).not.toContain('Incidencias');
  });

  it('muestra el tracto de ViajeSeguimiento, tal como llega', async () => {
    await render(<ViajeDetailSection viaje={SEGUIMIENTO_COMPLETO} />);

    const tracto = within(tarjetaDetalles()).getByText('Tracto').closest('div') as HTMLElement;
    expect(within(tracto).getByText('T-1021 · 84-AF-2K')).toBeInTheDocument();
  });

  it.each([
    ['null', { tracto: null }],
    ['ausente', {}],
  ])('tracto %s muestra «—»', async (_caso, parcial) => {
    await render(
      <ViajeDetailSection viaje={{ ...seguimientoEnEstado('EN_TRANSITO'), ...parcial }} />,
    );

    const celda = within(tarjetaDetalles()).getByText('Tracto').closest('div') as HTMLElement;
    expect(within(celda).getByText('Sin dato')).toBeInTheDocument();
  });

  it('origen, destinos y fecha ausentes muestran «—», sin error', async () => {
    await render(<ViajeDetailSection viaje={seguimientoEnEstado('EN_TRANSITO')} />);

    expect(within(tarjetaDetalles()).getAllByText('Sin dato')).toHaveLength(4);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('fecha_hora_servicio null y destinos vacíos muestran «—», sin error', async () => {
    await render(
      <ViajeDetailSection
        viaje={{
          ...SEGUIMIENTO_COMPLETO,
          destinos: [],
          fecha_hora_servicio: null,
        }}
      />,
    );

    expect(within(tarjetaDetalles()).getAllByText('Sin dato')).toHaveLength(2);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('abrir el detalle no llama a listarViajes', async () => {
    await render(<ViajeDetailSection viaje={SEGUIMIENTO_COMPLETO} />);
    await waitFor(() => expect(listEmergencias).toHaveBeenCalled());

    expect(listViajes).not.toHaveBeenCalled();
  });
});

describe('ViajeDetailSection — recorrido ocupa el ancho de su tarjeta', () => {
  it('usa `fit="fill"` del Timeline', async () => {
    await render(<ViajeDetailSection viaje={seguimientoEnEstado('EN_TRANSITO')} />);

    const lista = screen.getByRole('list', { name: 'Progreso del viaje' });
    expect(lista.closest('[data-fit="fill"]')).not.toBeNull();
  });
});

describe('ViajeDetailSection — emergencias en Incidencias', () => {
  const EN_ATENCION: EmergenciaCliente = {
    id: 'caso-uno',
    activada_en: '2026-11-09T15:10:00Z',
    estado: 'en_atencion',
  };
  const RESUELTA: EmergenciaCliente = {
    id: 'caso-dos',
    activada_en: '2026-11-09T12:40:00Z',
    estado: 'resuelta',
  };

  const entradasEmergencia = (): HTMLElement[] =>
    within(tarjetaIncidencias())
      .getAllByRole('listitem')
      .filter((li) => within(li).queryByText('Emergencia', { exact: true }) !== null);

  it('sin emergencias no hay entradas y se ve el estado vacío', async () => {
    await render(<ViajeDetailSection viaje={seguimientoEnEstado('EN_TRANSITO')} />);

    // Espera a que la consulta de emergencias resuelva antes de afirmar la ausencia.
    await waitFor(() => expect(listEmergencias).toHaveBeenCalled());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(within(tarjetaIncidencias()).getByText('Sin incidencias reportadas.')).toBeVisible();
  });

  it('una emergencia en atención se ve en Incidencias con su estado y su fecha y hora', async () => {
    vi.mocked(listEmergencias).mockResolvedValueOnce({
      emergencia_activa: true,
      casos: [EN_ATENCION],
    });
    await render(<ViajeDetailSection viaje={seguimientoEnEstado('EN_TRANSITO')} />);

    const aviso = await within(tarjetaIncidencias()).findByRole('alert');
    expect(aviso).toHaveTextContent('Emergencia');
    expect(aviso).toHaveTextContent('En atención');
    expect(aviso).toHaveTextContent(/9 nov 2026/);
    expect(aviso).not.toHaveTextContent('Resuelta');
    expect(within(aviso).queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByText('Sin incidencias reportadas.')).not.toBeInTheDocument();
  });

  it('una emergencia resuelta también se ve, con su estado y su fecha y hora, y sin alerta roja', async () => {
    vi.mocked(listEmergencias).mockResolvedValueOnce({
      emergencia_activa: false,
      casos: [RESUELTA],
    });
    await render(<ViajeDetailSection viaje={seguimientoEnEstado('EN_TRANSITO')} />);

    await within(tarjetaIncidencias()).findByText('Emergencia', { exact: true });
    const [entrada] = entradasEmergencia();
    expect(entrada).toHaveTextContent('Resuelta');
    expect(entrada).toHaveTextContent(/9 nov 2026/);
    expect(entrada).not.toHaveTextContent('En atención');
    expect(within(tarjetaIncidencias()).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('con dos casos se ven los dos: el que sigue en atención primero y el resuelto después', async () => {
    // El `bff` los entrega en cualquier orden.
    vi.mocked(listEmergencias).mockResolvedValueOnce({
      emergencia_activa: true,
      casos: [RESUELTA, EN_ATENCION],
    });
    await render(<ViajeDetailSection viaje={seguimientoEnEstado('EN_TRANSITO')} />);

    await within(tarjetaIncidencias()).findAllByText('Emergencia', { exact: true });
    const entradas = entradasEmergencia();
    expect(entradas).toHaveLength(2);
    expect(entradas[0]).toHaveTextContent('En atención');
    expect(entradas[1]).toHaveTextContent('Resuelta');
  });

  it('abierta y en atención son lo mismo para el cliente: «En atención»', async () => {
    vi.mocked(listEmergencias).mockResolvedValueOnce({
      emergencia_activa: true,
      casos: [{ ...EN_ATENCION, id: 'caso-abierto', estado: 'abierta' }],
    });
    await render(<ViajeDetailSection viaje={seguimientoEnEstado('EN_TRANSITO')} />);

    const aviso = await within(tarjetaIncidencias()).findByRole('alert');
    expect(aviso).toHaveTextContent('En atención');
    expect(aviso).not.toHaveTextContent(/abierta/i);
  });

  it('solo la que sigue en atención parpadea (el `blink` de la librería); la resuelta no', async () => {
    vi.mocked(listEmergencias).mockResolvedValueOnce({
      emergencia_activa: true,
      casos: [EN_ATENCION, RESUELTA],
    });
    await render(<ViajeDetailSection viaje={seguimientoEnEstado('EN_TRANSITO')} />);

    await within(tarjetaIncidencias()).findAllByText('Emergencia', { exact: true });
    const [activa, resuelta] = entradasEmergencia() as [HTMLElement, HTMLElement];
    const alertaActiva = activa.firstElementChild as HTMLElement;
    const alertaResuelta = resuelta.firstElementChild as HTMLElement;
    expect(alertaActiva).toHaveAttribute('data-blink');
    expect(alertaResuelta).not.toHaveAttribute('data-blink');
  });

  it('las emergencias van antes que las incidencias', async () => {
    vi.mocked(listEmergencias).mockResolvedValueOnce({
      emergencia_activa: true,
      casos: [{ ...EN_ATENCION, estado: 'abierta' }],
    });
    await render(
      <ViajeDetailSection
        viaje={seguimiento([
          {
            categoria: CATEGORIAS_CURADAS.retraso,
            estado: 'en_atencion',
            marca_tiempo: '2026-10-23T15:30:00Z',
          },
        ])}
      />,
    );

    await within(tarjetaIncidencias()).findByText('Emergencia', { exact: true });
    const items = within(tarjetaIncidencias()).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Emergencia');
    expect(items[1]).toHaveTextContent(CATEGORIAS_CURADAS.retraso);
  });
});

describe('ViajeDetailSection — encabezado y acciones', () => {
  it('en APROBADO ofrece «Cancelar servicio» en el encabezado y ninguna otra acción', async () => {
    await render(<ViajeDetailSection viaje={seguimientoEnEstado('APROBADO')} />);
    await waitFor(() => expect(listEmergencias).toHaveBeenCalled());

    const encabezado = screen.getByRole('heading', { level: 1 }).closest('header') as HTMLElement;
    expect(within(encabezado).getByRole('button', { name: 'Cancelar servicio' })).toBeVisible();
    expect(within(encabezado).getAllByRole('button')).toHaveLength(1);
  });

  it('en ASIGNADO hay un solo botón, «Cancelar servicio»; la emergencia no se ofrece', async () => {
    await render(<ViajeDetailSection viaje={seguimientoEnEstado('ASIGNADO')} />);
    await waitFor(() => expect(listEmergencias).toHaveBeenCalled());

    expect(screen.getByRole('button', { name: 'Cancelar servicio' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Rechazar servicio' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Activar emergencia' })).not.toBeInTheDocument();
  });

  it('en tránsito solo se ofrece la emergencia (la ventana de cancelar se cerró)', async () => {
    await render(<ViajeDetailSection viaje={seguimientoEnEstado('EN_TRANSITO')} />);

    expect(await screen.findByRole('button', { name: 'Activar emergencia' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Cancelar servicio' })).not.toBeInTheDocument();
  });

  it('un viaje terminal no ofrece ninguna acción y el contenedor no ocupa lugar', async () => {
    await render(<ViajeDetailSection viaje={seguimientoEnEstado('CERRADO')} />);
    await waitFor(() => expect(listEmergencias).toHaveBeenCalled());

    const encabezado = screen.getByRole('heading', { level: 1 }).closest('header') as HTMLElement;
    expect(within(encabezado).queryAllByRole('button')).toHaveLength(0);
  });

  it('con una emergencia activa la emergencia no se ofrece y el aviso está en Incidencias', async () => {
    vi.mocked(listEmergencias).mockResolvedValueOnce({
      emergencia_activa: true,
      casos: [{ id: 'caso-uno', activada_en: '2026-10-23T14:05:00Z', estado: 'en_atencion' }],
    });
    await render(<ViajeDetailSection viaje={seguimientoEnEstado('EN_TRANSITO')} />);

    await within(tarjetaIncidencias()).findByText('Emergencia', { exact: true });
    expect(screen.queryByRole('button', { name: 'Activar emergencia' })).not.toBeInTheDocument();
  });
});

describe('ViajeDetailSection — activación de emergencia según el hito', () => {
  it.each(['EN_TRANSITO', 'EN_DESTINO', 'EN_DESCARGA'])(
    '%s ofrece "Activar emergencia"',
    async (estado) => {
      await render(<ViajeDetailSection viaje={seguimientoEnEstado(estado)} />);
      expect(await screen.findByRole('button', { name: 'Activar emergencia' })).toBeEnabled();
    },
  );

  it.each(['ASIGNADO', 'EN_EMBARQUE'])('%s no la ofrece', async (estado) => {
    await render(<ViajeDetailSection viaje={seguimientoEnEstado(estado)} />);
    await waitFor(() => expect(listEmergencias).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: 'Activar emergencia' })).not.toBeInTheDocument();
  });
});

describe('ViajeDetailSection — ruta de navegación', () => {
  it('el breadcrumb vuelve al historial conservando el filtro y marca el viaje actual', async () => {
    await render(
      <ViajeDetailSection viaje={seguimientoEnEstado('EN_TRANSITO')} estadoHistorial="entregado" />,
    );
    const ruta = screen.getByRole('navigation', { name: 'Ruta de navegación' });
    expect(within(ruta).getByRole('link', { name: 'Historial de Viajes' })).toHaveAttribute(
      'href',
      '/viajes?estado=entregado',
    );
    expect(within(ruta).getByText('Viaje viaje-1').closest('[aria-current="page"]')).not.toBeNull();
  });
});

describe('ViajeDetailSection — panel de mensajes flotante (burbuja)', () => {
  const panel = (): HTMLElement => screen.getByRole('complementary', { name: 'Conversación' });
  const rejilla = (): HTMLElement | null =>
    screen.getByRole('region', { name: 'Seguimiento' }).parentElement;

  beforeEach(() => {
    mensajes.lista = [];
    window.localStorage.clear();
  });
  afterEach(() => vi.unstubAllGlobals());

  function pantallaAncha(): void {
    vi.stubGlobal(
      'matchMedia',
      (consulta: string): MediaQueryList =>
        ({
          matches: true,
          media: consulta,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
        }) as unknown as MediaQueryList,
    );
  }

  async function renderConPanel(conversacion?: React.ReactNode): Promise<void> {
    await render(
      <ViajeDetailSection
        viaje={seguimientoEnEstado('EN_TRANSITO')}
        {...(conversacion !== undefined ? { conversacion } : {})}
      />,
    );
  }

  it('sin conversación no hay panel ni botones', async () => {
    await renderConPanel();

    expect(screen.getByRole('region', { name: 'Seguimiento' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Incidencias' })).toBeInTheDocument();
    expect(screen.queryByRole('complementary', { name: 'Conversación' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /conversación/i })).not.toBeInTheDocument();
  });

  it('con conversación arranca CERRADO, como burbuja, y fuera de la rejilla y de <main>', async () => {
    await renderConPanel(<p>contenido de la conversación</p>);

    expect(panel()).toHaveAttribute('data-mode', 'bubble');
    const expandir = within(panel()).getByRole('button', { name: 'Expandir conversación' });
    expect(expandir).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('contenido de la conversación')).not.toBeVisible();
    // Se pinta por portal en <body>: no está dentro del detalle.
    expect(rejilla()).not.toContainElement(panel());
    expect(screen.getByRole('region', { name: 'Incidencias' })).not.toContainElement(panel());
    expect(document.body).toContainElement(panel());
  });

  it('la burbuja va ABAJO en pantallas angostas', async () => {
    await renderConPanel(<p>conversación</p>);
    expect(panel()).toHaveAttribute('data-anchor', 'bottom');
  });

  it('la burbuja va ARRIBA en pantalla ancha', async () => {
    pantallaAncha();
    await renderConPanel(<p>conversación</p>);

    expect(panel()).toHaveAttribute('data-mode', 'bubble');
    expect(panel()).toHaveAttribute('data-anchor', 'top');
  });

  it('abrirlo lo muestra como hoja, con su título, su subtítulo y el contenido', async () => {
    const user = userEvent.setup();
    await renderConPanel(<p>contenido de la conversación</p>);

    await user.click(screen.getByRole('button', { name: 'Expandir conversación' }));

    expect(panel()).toHaveAttribute('data-mode', 'sheet');
    expect(screen.getByText('contenido de la conversación')).toBeVisible();
    expect(within(panel()).getByRole('heading', { name: ETIQUETA_AI27 })).toBeInTheDocument();
    expect(within(panel()).getByText('viaje-1')).toBeInTheDocument();
    expect(within(panel()).getByRole('button', { name: 'Contraer conversación' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('el encabezado de la página no trae botones de la conversación', async () => {
    await renderConPanel(<p>conversación</p>);

    expect(screen.queryByRole('button', { name: /ocultar|mostrar/i })).not.toBeInTheDocument();
    expect(
      within(screen.getByRole('banner')).queryByRole('button', { name: /conversación/i }),
    ).toBeNull();
  });

  it('su botón lo contrae de vuelta a burbuja', async () => {
    const user = userEvent.setup();
    await renderConPanel(<p>contenido de la conversación</p>);

    await user.click(screen.getByRole('button', { name: 'Expandir conversación' }));
    await user.click(screen.getByRole('button', { name: 'Contraer conversación' }));

    expect(panel()).toHaveAttribute('data-mode', 'bubble');
    expect(screen.getByRole('button', { name: 'Expandir conversación' })).toBeInTheDocument();
  });

  it('Escape lo cierra mientras está abierto como hoja', async () => {
    const user = userEvent.setup();
    await renderConPanel(<p>contenido de la conversación</p>);
    await user.click(screen.getByRole('button', { name: 'Expandir conversación' }));
    expect(panel()).toHaveAttribute('data-mode', 'sheet');

    await user.keyboard('{Escape}');

    expect(panel()).toHaveAttribute('data-mode', 'bubble');
  });

  it('abrir o cerrar el panel no toca Seguimiento ni Incidencias', async () => {
    const user = userEvent.setup();
    await renderConPanel(<p>conversación</p>);

    await user.click(screen.getByRole('button', { name: 'Expandir conversación' }));
    await user.click(screen.getByRole('button', { name: 'Contraer conversación' }));

    expect(screen.getByRole('region', { name: 'Seguimiento' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Incidencias' })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Activar emergencia' })).toBeInTheDocument();
  });
});

describe('ViajeDetailSection — emergencia al cambiar de viaje', () => {
  it('el aviso de «Emergencia activada» de un viaje no se queda en el siguiente', async () => {
    vi.mocked(activarEmergencia).mockResolvedValue({
      id: 'emg-1',
      estado: 'abierta',
      activada_en: '2026-10-23T14:05:00Z',
    });
    function Cambiante() {
      const [viaje, setViaje] = useState(seguimiento([]));
      return (
        <>
          <button onClick={() => setViaje({ ...seguimiento([]), id: 'viaje-2' })}>
            Ir al otro viaje
          </button>
          <ViajeDetailSection viaje={viaje} />
        </>
      );
    }
    const user = userEvent.setup();
    await render(<Cambiante />);
    await user.click(await screen.findByRole('button', { name: 'Activar emergencia' }));
    await user.click(screen.getByRole('button', { name: 'Activar ahora' }));
    expect(await screen.findByText(/Emergencia activada\./)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Ir al otro viaje' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: /Viaje viaje-2/ }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Emergencia activada\./)).toBeNull();
  });
});
