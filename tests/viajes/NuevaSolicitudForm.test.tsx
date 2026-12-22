/*
 * NuevaSolicitudForm — alta de servicio del portal (E1-HU-001, E9-T4).
 *
 * Se afirma el COMPORTAMIENTO que exige la HU, no el detalle de implementación:
 *   - El botón de envío está deshabilitado mientras falte origen o destino. Tipo de escolta,
 *     sobreescolta, fecha y hora son opcionales (DEC-167 #1 y #3, DEC-148 #38).
 *   - El interruptor "Seguimiento con múltiples destinos" permite añadir y quitar destinos 1..N; solo ellos se
 *     numeran, y el último punto de la ruta es el "Destino final".
 *   - Los destinos se reordenan con el teclado (flechas) y arrastrando; se renumeran.
 *   - Tipo de escolta y sobreescolta opcional: hoy solo se ofrece Patrulla (moto oculta hasta
 *     la regla de zona, DEC-167 #10) y no viajan en el envío porque `CrearSolicitudEntrada` no
 *     los modela.
 *   - Un envío arma la forma de contrato `CrearSolicitudEntrada`: los destinos en orden y el
 *     destino final al último.
 *   - Un segundo clic mientras el envío está en vuelo no reenvía (anti-doble-clic).
 *
 * `crearSolicitud` se sustituye por un doble: aquí se prueba el formulario, no la red.
 *
 * Los campos se consultan por su ROL y nombre accesible (`textbox`/`checkbox`), no por
 * `getByLabelText`: el `FormField` de `@ai27-tech/ui` añade un asterisco de requerido
 * dentro del `<label>` (aria-hidden), así que el nombre accesible es "Origen", pero el
 * texto literal del label es "Origen *". El rol evita esa fragilidad.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Solicitud } from '@/lib/contracts';
import { NuevaSolicitudForm } from '@/features/viajes/NuevaSolicitudForm';
import { renderConRouter } from '../support/router';

const crearSolicitudMock = vi.fn<(entrada: unknown) => Promise<Solicitud>>();
vi.mock('@/lib/api/solicitudes', () => ({
  crearSolicitud: (entrada: unknown) => crearSolicitudMock(entrada),
}));

function solicitudCreada(): Solicitud {
  return {
    id: 'solicitud-nueva',
    estado: 'SOLICITADO',
    origen: 'CDMX',
    destinos: [{ nombre: 'Monterrey' }],
    marca_penalizacion: false,
    avisos: [],
    creado_en: '2026-12-01T12:00:00Z',
  };
}

const campo = (nombre: string | RegExp): HTMLInputElement =>
  screen.getByRole('textbox', { name: nombre });
const campoAusente = (nombre: string | RegExp): HTMLElement | null =>
  screen.queryByRole('textbox', { name: nombre });
const botonEnviar = (): HTMLButtonElement =>
  screen.getByRole('button', { name: /Solicitar servicio/ });

type Usuario = ReturnType<typeof userEvent.setup>;

/** Fecha y hora válidas que usan las pruebas, y el instante UTC que debe viajar. */
/** Como se captura la fecha (`DD/MM/AAAA`) y la hora (`HHmm` + AM) en los campos de la librería. */
const FECHA_TEXTO = '20/11/2026';
const HORA_DIGITOS = '0930';
const FECHA_HORA_UTC = new Date(2026, 10, 20, 9, 30, 0, 0).toISOString();

/** Abre el `Select` por su etiqueta y elige la opción por su texto. */
async function elegirOpcion(user: Usuario, etiqueta: string, opcion: string): Promise<void> {
  await user.click(screen.getByRole('button', { name: etiqueta }));
  await user.click(screen.getByRole('option', { name: opcion }));
}

/** Escribe la fecha como `DD/MM/AAAA` (así se captura) y sale del campo para confirmarla. */
async function escribirFecha(user: Usuario, texto: string): Promise<void> {
  const campo = screen.getByLabelText(/Fecha del servicio/);
  await user.click(campo);
  await user.type(campo, texto);
  await user.tab();
}

/** Escribe la hora por segmentos: `0930` y el período (`a` o `p`) del formato de 12 horas. */
async function escribirHora(user: Usuario, digitos: string, periodo: 'a' | 'p'): Promise<void> {
  await user.click(screen.getByRole('textbox', { name: 'Horas' }));
  await user.keyboard(digitos + periodo);
}

/** Completa la fecha y la hora, que son opcionales pero viajan cuando se capturan. */
async function completarFechaHora(user: Usuario): Promise<void> {
  await escribirFecha(user, FECHA_TEXTO);
  await escribirHora(user, HORA_DIGITOS, 'a');
}

/** Monta el form y espera a que el router de memoria lo pinte (render asíncrono). */
async function montar(): Promise<void> {
  renderConRouter(<NuevaSolicitudForm />);
  await screen.findByRole('textbox', { name: 'Origen' });
}

beforeEach(() => {
  crearSolicitudMock.mockReset();
  crearSolicitudMock.mockResolvedValue(solicitudCreada());
});

describe('NuevaSolicitudForm · envío deshabilitado', () => {
  it('deshabilita el envío mientras falte origen o destino y lo habilita con solo la ruta', async () => {
    const user = userEvent.setup();
    await montar();
    expect(botonEnviar()).toBeDisabled();
    await user.type(campo('Origen'), 'CDMX Vallejo');
    expect(botonEnviar()).toBeDisabled(); // falta el destino final
    await user.type(campo('Destino final'), 'Laredo, US');
    expect(botonEnviar()).toBeEnabled();
  });

  it('se envía con solo origen y destino: sin escolta, fecha ni hora', async () => {
    const user = userEvent.setup();
    await montar();
    await user.type(campo('Origen'), 'CDMX');
    await user.type(campo('Destino final'), 'Monterrey');
    await user.click(botonEnviar());
    await waitFor(() => expect(crearSolicitudMock).toHaveBeenCalledTimes(1));
    expect(crearSolicitudMock).toHaveBeenCalledWith({
      origen: 'CDMX',
      destinos: [{ nombre: 'Monterrey' }],
    });
  });

  it('ya no marca como obligatorios el tipo de escolta, la fecha ni la hora', async () => {
    await montar();
    for (const nombre of ['Tipo de escolta', 'Fecha del servicio', 'Hora del servicio']) {
      const etiqueta = screen.getAllByText(nombre).find((el) => el.tagName === 'LABEL');
      expect(etiqueta, nombre).toBeDefined();
      expect(etiqueta).not.toHaveTextContent('*');
    }
  });

  it('vuelve a deshabilitar el envío si el destino se borra', async () => {
    const user = userEvent.setup();
    await montar();

    await user.type(campo('Origen'), 'CDMX');
    const destino = campo('Destino final');
    await user.type(destino, 'Monterrey');
    await completarFechaHora(user);
    expect(botonEnviar()).toBeEnabled();

    await user.clear(destino);
    expect(botonEnviar()).toBeDisabled();
  });

  it('una parada vacía mantiene el envío deshabilitado', async () => {
    const user = userEvent.setup();
    await montar();

    await user.type(campo('Origen'), 'CDMX');
    await user.type(campo('Destino final'), 'Guadalajara');
    await completarFechaHora(user);
    expect(botonEnviar()).toBeEnabled();

    // Activar paradas abre una parada vacía: bloquea el envío hasta que tenga texto.
    await user.click(screen.getByRole('switch', { name: 'Seguimiento con múltiples destinos' }));
    expect(botonEnviar()).toBeDisabled();

    await user.type(campo('Destino 1'), 'Monterrey');
    expect(botonEnviar()).toBeEnabled();

    // Una segunda parada vacía vuelve a bloquearlo.
    await user.click(screen.getByRole('button', { name: 'Agregar otro destino' }));
    expect(botonEnviar()).toBeDisabled();
  });
});

describe('NuevaSolicitudForm · indicación de lo que falta', () => {
  /** La indicación es la descripción accesible del botón de envío. */
  const indicacion = (): string => botonEnviar().getAttribute('aria-describedby') ?? '';
  const textoIndicacion = (): string =>
    indicacion()
      .split(' ')
      .map((id) => document.getElementById(id)?.textContent ?? '')
      .join(' ');

  it('al inicio lista el origen y el destino', async () => {
    await montar();
    expect(screen.getByText('Escribe el origen')).toBeVisible();
    expect(screen.getByText('Escribe el destino')).toBeVisible();
  });

  it('el botón sigue deshabilitado y apunta a la indicación', async () => {
    await montar();
    expect(botonEnviar()).toBeDisabled();
    expect(botonEnviar()).toHaveAccessibleDescription(/Escribe el origen/);
    expect(textoIndicacion()).toContain('Escribe el destino');
  });

  it('nombra el destino intermedio vacío por su número', async () => {
    const user = userEvent.setup();
    await montar();
    await user.type(campo('Origen'), 'CDMX');
    await user.type(campo('Destino final'), 'Laredo, US');
    await user.click(screen.getByRole('switch', { name: 'Seguimiento con múltiples destinos' }));

    expect(screen.getByText('Escribe el destino 1')).toBeVisible();
    expect(screen.queryByText('Escribe el origen')).not.toBeInTheDocument();
    expect(screen.queryByText('Escribe el destino')).not.toBeInTheDocument();
  });

  it('incluye el aviso de hora a medias', async () => {
    const user = userEvent.setup();
    await montar();
    await user.type(campo('Origen'), 'CDMX');
    await user.type(campo('Destino final'), 'Monterrey');
    await escribirFecha(user, FECHA_TEXTO);

    expect(textoIndicacion()).toContain('Indica también la hora.');
  });

  it('desaparece cuando no falta nada y el botón ya no la apunta', async () => {
    const user = userEvent.setup();
    await montar();
    await user.type(campo('Origen'), 'CDMX');
    await user.type(campo('Destino final'), 'Monterrey');

    expect(botonEnviar()).toBeEnabled();
    expect(botonEnviar()).not.toHaveAttribute('aria-describedby');
    expect(screen.queryByText('Escribe el origen')).not.toBeInTheDocument();
    expect(screen.queryByText('Escribe el destino')).not.toBeInTheDocument();
  });
});

describe('NuevaSolicitudForm · paradas múltiples', () => {
  it('agrega y quita paradas una por una; solo las paradas se numeran', async () => {
    const user = userEvent.setup();
    await montar();

    // Sin paradas: solo Origen y Destino.
    expect(campo('Destino final')).toBeInTheDocument();
    expect(campoAusente('Destino 1')).not.toBeInTheDocument();

    // Activar abre la Parada 1; el Destino conserva su nombre (no se numera).
    await user.click(screen.getByRole('switch', { name: 'Seguimiento con múltiples destinos' }));
    expect(campo('Destino 1')).toBeInTheDocument();
    expect(campo('Destino final')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Agregar otro destino' }));
    expect(campo('Destino 2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Agregar otro destino' }));
    expect(campo('Destino 3')).toBeInTheDocument();

    // Quitar la parada 2 renumera: la que era 3 pasa a ser la 2.
    await user.click(screen.getByRole('button', { name: 'Quitar Destino 2' }));
    expect(campoAusente('Destino 3')).not.toBeInTheDocument();
    expect(campo('Destino 2')).toBeInTheDocument();
  });

  it('quitar la última parada desmarca "Seguimiento con múltiples destinos"', async () => {
    const user = userEvent.setup();
    await montar();

    const casilla = screen.getByRole('switch', { name: 'Seguimiento con múltiples destinos' });
    await user.click(casilla);
    expect(casilla).toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Quitar Destino 1' }));
    expect(casilla).not.toBeChecked();
    expect(campoAusente('Destino 1')).not.toBeInTheDocument();
  });

  it('desactivar "Seguimiento con múltiples destinos" descarta las paradas y conserva el destino', async () => {
    const user = userEvent.setup();
    await montar();

    await user.type(campo('Destino final'), 'Laredo, US');
    await user.click(screen.getByRole('switch', { name: 'Seguimiento con múltiples destinos' }));
    await user.click(screen.getByRole('button', { name: 'Agregar otro destino' }));
    expect(campo('Destino 2')).toBeInTheDocument();

    await user.click(screen.getByRole('switch', { name: 'Seguimiento con múltiples destinos' })); // desactiva
    expect(campoAusente('Destino 1')).not.toBeInTheDocument();
    expect(campoAusente('Destino 2')).not.toBeInTheDocument();
    expect(campo('Destino final')).toHaveValue('Laredo, US');
  });

  it('envía las paradas en orden y el destino final al último', async () => {
    const user = userEvent.setup();
    await montar();

    await user.type(campo('Origen'), 'CDMX Vallejo');
    await user.type(campo('Destino final'), 'Laredo, US');
    await user.click(screen.getByRole('switch', { name: 'Seguimiento con múltiples destinos' }));
    await user.type(campo('Destino 1'), 'Monterrey');
    await user.click(screen.getByRole('button', { name: 'Agregar otro destino' }));
    await user.type(campo('Destino 2'), 'Nuevo Laredo');
    await completarFechaHora(user);

    await user.click(botonEnviar());

    await waitFor(() => expect(crearSolicitudMock).toHaveBeenCalledTimes(1));
    expect(crearSolicitudMock).toHaveBeenCalledWith({
      origen: 'CDMX Vallejo',
      destinos: [{ nombre: 'Monterrey' }, { nombre: 'Nuevo Laredo' }, { nombre: 'Laredo, US' }],
      fecha_hora_servicio: FECHA_HORA_UTC,
    });
    expect(await screen.findByRole('heading', { name: 'Solicitud enviada' })).toBeInTheDocument();
  });
  it('la pantalla de éxito se anuncia y no enlaza al detalle (la solicitud aún no es viaje)', async () => {
    const user = userEvent.setup();
    await montar();
    await user.type(campo('Origen'), 'CDMX Vallejo');
    await user.type(campo('Destino final'), 'Laredo, US');
    await completarFechaHora(user);
    await user.click(botonEnviar());
    const titulo = await screen.findByRole('heading', { name: 'Solicitud enviada' });
    expect(screen.getByRole('status')).toContainElement(titulo);
    expect(screen.getByRole('button', { name: 'Ver mis viajes' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nueva solicitud' })).toBeInTheDocument();
    expect(screen.queryByRole('link')).toBeNull();
  });
});

describe('NuevaSolicitudForm · reordenar destinos', () => {
  function mover(nombre: string, tecla: 'ArrowUp' | 'ArrowDown'): void {
    const asa = screen.getByRole('button', { name: `Reordenar ${nombre}` });
    fireEvent.keyDown(asa, { key: ' ' });
    fireEvent.keyDown(asa, { key: tecla });
    fireEvent.keyDown(asa, { key: ' ' });
  }

  /** Abre tres destinos con nombre: Monterrey, Saltillo y Nuevo Laredo. */
  async function conTresDestinos(): Promise<ReturnType<typeof userEvent.setup>> {
    const user = userEvent.setup();
    await montar();
    await user.type(campo('Origen'), 'CDMX');
    await user.type(campo('Destino final'), 'Laredo, US');
    await user.click(screen.getByRole('switch', { name: 'Seguimiento con múltiples destinos' }));
    await user.type(campo('Destino 1'), 'Monterrey');
    await user.click(screen.getByRole('button', { name: 'Agregar otro destino' }));
    await user.type(campo('Destino 2'), 'Saltillo');
    await user.click(screen.getByRole('button', { name: 'Agregar otro destino' }));
    await user.type(campo('Destino 3'), 'Nuevo Laredo');
    return user;
  }

  it('las flechas mueven un destino y los destinos se renumeran por posición', async () => {
    await conTresDestinos();

    // ↓ sobre el Destino 1 lo pasa a la posición 2: Saltillo queda primero.
    mover('Destino 1', 'ArrowDown');

    expect(campo('Destino 1')).toHaveValue('Saltillo');
    expect(campo('Destino 2')).toHaveValue('Monterrey');
    expect(campo('Destino 3')).toHaveValue('Nuevo Laredo');
    expect(screen.getByRole('status')).toHaveTextContent('posición 2 de 3');
  });

  it('el primero no sube y el último no baja', async () => {
    await conTresDestinos();

    mover('Destino 1', 'ArrowUp');
    mover('Destino 3', 'ArrowDown');

    expect(campo('Destino 1')).toHaveValue('Monterrey');
    expect(campo('Destino 2')).toHaveValue('Saltillo');
    expect(campo('Destino 3')).toHaveValue('Nuevo Laredo');
  });

  it('el envío respeta el orden reordenado y deja el destino final al último', async () => {
    const user = await conTresDestinos();

    mover('Destino 3', 'ArrowUp');
    await completarFechaHora(user);
    await user.click(botonEnviar());

    await waitFor(() => expect(crearSolicitudMock).toHaveBeenCalledTimes(1));
    expect(crearSolicitudMock).toHaveBeenCalledWith({
      origen: 'CDMX',
      destinos: [
        { nombre: 'Monterrey' },
        { nombre: 'Nuevo Laredo' },
        { nombre: 'Saltillo' },
        { nombre: 'Laredo, US' },
      ],
      fecha_hora_servicio: FECHA_HORA_UTC,
    });
  });
});

describe('NuevaSolicitudForm · tipo de servicio', () => {
  it('ofrece solo Local y Foráneo', async () => {
    const user = userEvent.setup();
    await montar();
    const disparador = screen.getByRole('button', { name: 'Tipo de servicio' });
    await user.click(disparador);

    const nombres = screen
      .getAllByRole('option')
      .map((opcion) => opcion.textContent?.trim())
      .filter((nombre) => nombre !== 'Selecciona un tipo');
    expect(nombres).toEqual(['Local', 'Foráneo']);
  });

  it('envía el código del tipo elegido en `tipo_servicio`', async () => {
    const user = userEvent.setup();
    await montar();
    await user.type(campo('Origen'), 'CDMX');
    await user.type(campo('Destino final'), 'Monterrey');
    await elegirOpcion(user, 'Tipo de servicio', 'Foráneo');
    await completarFechaHora(user);

    await user.click(botonEnviar());

    await waitFor(() => expect(crearSolicitudMock).toHaveBeenCalledTimes(1));
    expect(crearSolicitudMock).toHaveBeenCalledWith({
      origen: 'CDMX',
      destinos: [{ nombre: 'Monterrey' }],
      tipo_servicio: 'foraneo',
      fecha_hora_servicio: FECHA_HORA_UTC,
    });
  });

  it('sigue siendo opcional: sin elegirlo no viaja `tipo_servicio` y el envío se habilita', async () => {
    const user = userEvent.setup();
    await montar();
    await user.type(campo('Origen'), 'CDMX');
    await user.type(campo('Destino final'), 'Monterrey');
    await completarFechaHora(user);

    expect(botonEnviar()).toBeEnabled();
    await user.click(botonEnviar());

    await waitFor(() => expect(crearSolicitudMock).toHaveBeenCalledTimes(1));
    expect(crearSolicitudMock.mock.calls[0]?.[0]).not.toHaveProperty('tipo_servicio');
  });

  it('la vista previa muestra la etiqueta del tipo elegido', async () => {
    const user = userEvent.setup();
    await montar();
    const vista = within(
      screen.getByRole('complementary', { name: 'Vista previa de la solicitud' }),
    );

    await elegirOpcion(user, 'Tipo de servicio', 'Local');

    expect(vista.getByText('Local')).toBeInTheDocument();
  });
});

describe('NuevaSolicitudForm · escolta', () => {
  const elegir = elegirOpcion;

  async function llenarRuta(user: Usuario): Promise<void> {
    await user.type(campo('Origen'), 'CDMX');
    await user.type(campo('Destino final'), 'Monterrey');
  }

  it('ofrece solo Patrulla en escolta y sobreescolta: moto no aparece (DEC-167 #10)', async () => {
    const user = userEvent.setup();
    await montar();
    await user.click(screen.getByRole('button', { name: 'Tipo de escolta' }));
    expect(screen.getByRole('option', { name: 'Patrulla' })).toBeVisible();
    expect(screen.queryByRole('option', { name: 'Moto' })).not.toBeInTheDocument();
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('switch', { name: 'Agregar sobreescolta' }));
    await user.click(screen.getByRole('button', { name: 'Tipo de sobreescolta' }));
    expect(screen.getByRole('option', { name: 'Patrulla' })).toBeVisible();
    expect(screen.queryByRole('option', { name: 'Moto' })).not.toBeInTheDocument();
  });

  it('la sobreescolta está apagada: no muestra su tipo hasta encender el interruptor', async () => {
    const user = userEvent.setup();
    await montar();

    const interruptor = screen.getByRole('switch', { name: 'Agregar sobreescolta' });
    expect(interruptor).not.toBeChecked();
    expect(screen.queryByRole('button', { name: 'Tipo de sobreescolta' })).not.toBeInTheDocument();

    await user.click(interruptor);
    expect(interruptor).toBeChecked();
    expect(screen.getByRole('button', { name: 'Tipo de sobreescolta' })).toBeInTheDocument();
  });

  it('con sobreescolta encendida y sin tipo el envío sigue habilitado y se envía', async () => {
    const user = userEvent.setup();
    await montar();
    await llenarRuta(user);
    await user.click(screen.getByRole('switch', { name: 'Agregar sobreescolta' }));
    expect(botonEnviar()).toBeEnabled();
    await user.click(botonEnviar());
    await waitFor(() => expect(crearSolicitudMock).toHaveBeenCalledTimes(1));
    expect(crearSolicitudMock).toHaveBeenCalledWith({
      origen: 'CDMX',
      destinos: [{ nombre: 'Monterrey' }],
    });
  });

  it('la vista previa muestra el tipo de escolta y la sobreescolta', async () => {
    const user = userEvent.setup();
    await montar();
    const vista = within(
      screen.getByRole('complementary', { name: 'Vista previa de la solicitud' }),
    );

    expect(vista.getByText('No')).toBeInTheDocument();

    await elegir(user, 'Tipo de escolta', 'Patrulla');
    await user.click(screen.getByRole('switch', { name: 'Agregar sobreescolta' }));
    await elegir(user, 'Tipo de sobreescolta', 'Patrulla');

    expect(vista.getAllByText('Patrulla')).toHaveLength(2);
  });

  it('la vista previa muestra «Sin definir» con escolta, fecha y hora vacías', async () => {
    await montar();
    const vista = within(
      screen.getByRole('complementary', { name: 'Vista previa de la solicitud' }),
    );
    for (const rotulo of ['Tipo de escolta', 'Fecha y hora']) {
      expect(vista.getByText(rotulo).parentElement, rotulo).toHaveTextContent('Sin definir');
    }
  });

  it('la escolta no se envía: el contrato aún no la modela', async () => {
    const user = userEvent.setup();
    await montar();
    await llenarRuta(user);
    await completarFechaHora(user);
    await elegir(user, 'Tipo de escolta', 'Patrulla');
    await user.click(screen.getByRole('switch', { name: 'Agregar sobreescolta' }));
    await elegir(user, 'Tipo de sobreescolta', 'Patrulla');

    await user.click(botonEnviar());

    await waitFor(() => expect(crearSolicitudMock).toHaveBeenCalledTimes(1));
    // Solo viajan los campos del contrato: ni `escolta` ni `sobreescolta`.
    expect(crearSolicitudMock).toHaveBeenCalledWith({
      origen: 'CDMX',
      destinos: [{ nombre: 'Monterrey' }],
      fecha_hora_servicio: FECHA_HORA_UTC,
    });
  });
});

describe('NuevaSolicitudForm · fecha y hora', () => {
  /** Solo la ruta; la fecha y la hora las pone cada prueba. */
  async function llenarRuta(user: Usuario): Promise<void> {
    await user.type(campo('Origen'), 'CDMX');
    await user.type(campo('Destino final'), 'Monterrey');
  }

  it('envía Fecha y Hora como un solo `fecha_hora_servicio` en UTC', async () => {
    const user = userEvent.setup();
    await montar();
    await llenarRuta(user);
    await escribirFecha(user, FECHA_TEXTO);
    await escribirHora(user, HORA_DIGITOS, 'a');
    await user.click(botonEnviar());

    await waitFor(() => expect(crearSolicitudMock).toHaveBeenCalledTimes(1));
    expect(crearSolicitudMock).toHaveBeenCalledWith({
      origen: 'CDMX',
      destinos: [{ nombre: 'Monterrey' }],
      // Hora de pared del navegador convertida a UTC; independiente de la zona de la prueba.
      fecha_hora_servicio: FECHA_HORA_UTC,
    });
  });

  it('la hora de 12 horas con PM se envía en 24 horas (09:30 PM = 21:30)', async () => {
    const user = userEvent.setup();
    await montar();
    await llenarRuta(user);
    await escribirFecha(user, FECHA_TEXTO);
    await escribirHora(user, HORA_DIGITOS, 'p');
    await user.click(botonEnviar());

    await waitFor(() => expect(crearSolicitudMock).toHaveBeenCalledTimes(1));
    expect(crearSolicitudMock.mock.calls[0]?.[0]).toMatchObject({
      fecha_hora_servicio: new Date(2026, 10, 20, 21, 30, 0, 0).toISOString(),
    });
  });

  it('la fecha confirmada se ve como `AAAA Mmm DD` y la hora con AM/PM', async () => {
    const user = userEvent.setup();
    await montar();
    await escribirFecha(user, FECHA_TEXTO);
    await escribirHora(user, HORA_DIGITOS, 'p');
    await user.tab();

    expect(screen.getByLabelText(/Fecha del servicio/)).toHaveValue('2026 Nov 20');
    expect(screen.getByRole('textbox', { name: 'AM/PM' })).toHaveValue('PM');
  });

  it('sin fecha ni hora el envío se habilita y no viaja `fecha_hora_servicio`', async () => {
    const user = userEvent.setup();
    await montar();
    await llenarRuta(user);
    expect(botonEnviar()).toBeEnabled();
    await user.click(botonEnviar());
    await waitFor(() => expect(crearSolicitudMock).toHaveBeenCalledTimes(1));
    expect(crearSolicitudMock.mock.calls[0]?.[0]).not.toHaveProperty('fecha_hora_servicio');
  });

  it('con solo la fecha bloquea el envío y pide la hora; al completarla se habilita', async () => {
    const user = userEvent.setup();
    await montar();
    await llenarRuta(user);
    await escribirFecha(user, FECHA_TEXTO);
    expect(botonEnviar()).toBeDisabled();
    // El aviso sale bajo el campo y en la indicación previa al botón.
    expect(screen.getAllByText('Indica también la hora.')).toHaveLength(2);
    await escribirHora(user, HORA_DIGITOS, 'a');
    expect(botonEnviar()).toBeEnabled();
    expect(screen.queryByText('Indica también la hora.')).not.toBeInTheDocument();
  });

  it('con solo la hora bloquea el envío y pide la fecha', async () => {
    const user = userEvent.setup();
    await montar();
    await llenarRuta(user);
    await escribirHora(user, HORA_DIGITOS, 'a');
    expect(botonEnviar()).toBeDisabled();
    expect(screen.getAllByText('Indica también la fecha.')).toHaveLength(2);
  });

  it('una fecha que no existe (31/02/2026) no se acepta: el campo queda vacío', async () => {
    const user = userEvent.setup();
    await montar();
    await llenarRuta(user);
    await escribirFecha(user, '31/02/2026');
    await escribirHora(user, HORA_DIGITOS, 'a');
    expect(screen.getByLabelText(/Fecha del servicio/)).toHaveValue('');
    expect(botonEnviar()).toBeDisabled();
  });
});

describe('NuevaSolicitudForm · anti-doble-clic', () => {
  it('no reenvía con un segundo clic mientras el envío está en vuelo', async () => {
    const user = userEvent.setup();
    // Creación que no resuelve hasta que la liberamos: mantiene el estado "pending".
    let liberar: (v: Solicitud) => void = () => {};
    crearSolicitudMock.mockImplementation(
      () =>
        new Promise<Solicitud>((resolve) => {
          liberar = resolve;
        }),
    );

    await montar();
    await user.type(campo('Origen'), 'CDMX');
    await user.type(campo('Destino final'), 'Monterrey');
    await completarFechaHora(user);

    const boton = botonEnviar();
    await user.click(boton);
    // Mientras está en vuelo, el botón queda deshabilitado (loading) y no reenvía.
    expect(boton).toBeDisabled();
    await user.click(boton);

    expect(crearSolicitudMock).toHaveBeenCalledTimes(1);

    liberar(solicitudCreada());
    expect(await screen.findByRole('heading', { name: 'Solicitud enviada' })).toBeInTheDocument();
  });
});
