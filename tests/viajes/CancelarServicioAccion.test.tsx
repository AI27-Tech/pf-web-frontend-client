/*
 * CancelarServicioAccion — cancelar el viaje, carril cliente (E1-HU-002 / E9-T7, AI27-26).
 * Desde tracer.45 solo hay cancelar: el cliente ya no rechaza el servicio asignado
 * (DEC-148 #14).
 *
 * Estados obligatorios del ticket cubiertos aquí:
 *   - ventana de cancelación ABIERTA: el botón se ofrece en los estados esperados;
 *   - ventana CERRADA: en EN_EMBARQUE/EN_TRANSITO la tarjeta no se pinta (no hay un fallo
 *     al pulsar);
 *   - viaje ya TERMINAL: tampoco se pinta;
 *   - NO existe la acción «Rechazar servicio» en ningún estado;
 *   - el botón de confirmar EXIGE motivo (deshabilitado mientras esté vacío);
 *   - cancelar manda CANCELADO_POR_CLIENTE;
 *   - en éxito, el 200 refresca la caché `['viaje', id]` SIN un segundo GET;
 *   - carrera con una transición de operación: el 409 muestra un mensaje claro.
 *
 * El carril de API (`@/lib/api/viajes`) se sustituye por dobles: estas pruebas fijan el
 * COMPORTAMIENTO de la UI (qué ofrece, qué manda, cómo refresca), no la pila HTTP.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ViajeSeguimiento } from '@/lib/contracts';
import { ApiError } from '@/lib/api/errors';

const transicionarViajeCliente = vi.fn();
const getViaje = vi.fn();
vi.mock('@/lib/api/viajes', async () => {
  const real = await vi.importActual<typeof import('@/lib/api/viajes')>('@/lib/api/viajes');
  return {
    ...real,
    transicionarViajeCliente: (...args: unknown[]) => transicionarViajeCliente(...args),
    getViaje: (...args: unknown[]) => getViaje(...args),
  };
});

const { CancelarServicioAccion } = await import('@/features/viajes/CancelarServicioAccion');
const { renderConQuery } = await import('../support/query');
const { viajeQueryKey } = await import('@/features/viajes/useViajeSeguimiento');

function seguimiento(estado: string): ViajeSeguimiento {
  return { id: 'viaje-1', hito: { estado, etiqueta: estado }, eta: null, incidencias: [] };
}

beforeEach(() => {
  transicionarViajeCliente.mockReset();
  getViaje.mockReset();
});

afterEach(() => vi.restoreAllMocks());

describe('CancelarServicioAccion — ventana de disponibilidad (E9-T7)', () => {
  it.each(['APROBADO', 'ASIGNADO', 'APTO_PARA_SALIDA'])('en %s ofrece CANCELAR', (estado) => {
    renderConQuery(<CancelarServicioAccion viaje={seguimiento(estado)} />);
    expect(screen.getByRole('button', { name: 'Cancelar servicio' })).toBeInTheDocument();
  });

  it.each(['APROBADO', 'ASIGNADO', 'APTO_PARA_SALIDA'])(
    'en %s NO ofrece rechazar el servicio (DEC-148 #14)',
    (estado) => {
      renderConQuery(<CancelarServicioAccion viaje={seguimiento(estado)} />);
      expect(screen.queryByRole('button', { name: 'Rechazar servicio' })).not.toBeInTheDocument();
    },
  );

  it.each(['EN_EMBARQUE', 'EN_TRANSITO'])(
    'ventana CERRADA en %s: no pinta la tarjeta ni ofrece botones',
    (estado) => {
      renderConQuery(<CancelarServicioAccion viaje={seguimiento(estado)} />);
      // La tarjeta solo existe cuando la acción está permitida.
      expect(screen.queryByText('Cancelación')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Cancelar servicio' })).not.toBeInTheDocument();
    },
  );

  it.each(['CERRADO', 'CANCELADO_POR_CLIENTE'])(
    'viaje TERMINAL en %s: no pinta la tarjeta ni ofrece botones',
    (estado) => {
      renderConQuery(<CancelarServicioAccion viaje={seguimiento(estado)} />);
      expect(screen.queryByText('Cancelación')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Cancelar servicio' })).not.toBeInTheDocument();
    },
  );
});

describe('CancelarServicioAccion — el motivo es obligatorio (E9-T7, DEC-111)', () => {
  it('el botón de confirmar está deshabilitado mientras el motivo esté vacío', async () => {
    const user = userEvent.setup();
    renderConQuery(<CancelarServicioAccion viaje={seguimiento('APROBADO')} />);

    await user.click(screen.getByRole('button', { name: 'Cancelar servicio' }));

    // El botón de confirmar del diálogo («Confirmar cancelación») empieza inerte: falta
    // el motivo. Su etiqueta es distinta del disparador, así que no hay ambigüedad.
    const confirmar = screen.getByRole('button', { name: 'Confirmar cancelación' });
    expect(confirmar).toBeDisabled();

    // Solo espacios: sigue deshabilitado (el recorte lo deja vacío).
    await user.type(screen.getByLabelText('Motivo de la cancelación'), '   ');
    expect(confirmar).toBeDisabled();
    expect(transicionarViajeCliente).not.toHaveBeenCalled();

    // Con texto real: se habilita.
    await user.type(screen.getByLabelText('Motivo de la cancelación'), 'ya no lo necesito');
    await waitFor(() => expect(confirmar).toBeEnabled());
  });
});

describe('CancelarServicioAccion — indicación de lo que falta', () => {
  it('muestra «Escribe el motivo» con el motivo vacío, el botón la apunta y desaparece al escribir', async () => {
    const user = userEvent.setup();
    renderConQuery(<CancelarServicioAccion viaje={seguimiento('APROBADO')} />);

    await user.click(screen.getByRole('button', { name: 'Cancelar servicio' }));

    const confirmar = screen.getByRole('button', { name: 'Confirmar cancelación' });
    expect(screen.getByText('Escribe el motivo')).toBeVisible();
    expect(confirmar).toBeDisabled();
    expect(confirmar).toHaveAccessibleDescription('Escribe el motivo');

    await user.type(screen.getByLabelText('Motivo de la cancelación'), 'ya no lo necesito');

    expect(screen.queryByText('Escribe el motivo')).not.toBeInTheDocument();
    expect(confirmar).toBeEnabled();
    expect(confirmar).not.toHaveAttribute('aria-describedby');
  });
});

describe('CancelarServicioAccion — la acción manda CANCELADO_POR_CLIENTE (E9-T7)', () => {
  it('cancelar manda CANCELADO_POR_CLIENTE con su propio motivo', async () => {
    transicionarViajeCliente.mockImplementation((_id, aEstado) =>
      Promise.resolve(seguimiento(aEstado)),
    );
    const user = userEvent.setup();
    renderConQuery(<CancelarServicioAccion viaje={seguimiento('APROBADO')} />);

    await user.click(screen.getByRole('button', { name: 'Cancelar servicio' }));
    await user.type(screen.getByLabelText('Motivo de la cancelación'), 'cambio de planes');
    await user.click(screen.getByRole('button', { name: 'Confirmar cancelación' }));

    await waitFor(() => expect(transicionarViajeCliente).toHaveBeenCalledTimes(1));
    expect(transicionarViajeCliente).toHaveBeenLastCalledWith(
      'viaje-1',
      'CANCELADO_POR_CLIENTE',
      'cambio de planes',
    );
  });
});

describe('CancelarServicioAccion — el 200 refresca la caché sin segundo GET (E9-T7)', () => {
  it('siembra ViajeSeguimiento devuelto en [viaje, id] y no llama a getViaje', async () => {
    const devuelto = seguimiento('CANCELADO_POR_CLIENTE');
    transicionarViajeCliente.mockResolvedValue(devuelto);
    const user = userEvent.setup();
    const { client } = renderConQuery(<CancelarServicioAccion viaje={seguimiento('APROBADO')} />);

    await user.click(screen.getByRole('button', { name: 'Cancelar servicio' }));
    await user.type(screen.getByLabelText('Motivo de la cancelación'), 'ya no');
    await user.click(screen.getByRole('button', { name: 'Confirmar cancelación' }));

    await waitFor(() => expect(transicionarViajeCliente).toHaveBeenCalledTimes(1));
    // La caché del seguimiento quedó con la respuesta del 200, tal cual.
    await waitFor(() => expect(client.getQueryData(viajeQueryKey('viaje-1'))).toEqual(devuelto));
    // Y no hubo un segundo GET del viaje.
    expect(getViaje).not.toHaveBeenCalled();
  });
});

describe('CancelarServicioAccion — carrera con operación (409) (E9-T7)', () => {
  it('un 409 muestra un mensaje claro de que el viaje cambió de estado', async () => {
    transicionarViajeCliente.mockRejectedValue(
      new ApiError('conflicto', 'POST respondió 409', 409, 'transicion_no_permitida'),
    );
    const user = userEvent.setup();
    renderConQuery(<CancelarServicioAccion viaje={seguimiento('APTO_PARA_SALIDA')} />);

    await user.click(screen.getByRole('button', { name: 'Cancelar servicio' }));
    await user.type(screen.getByLabelText('Motivo de la cancelación'), 'cambio de planes');
    await user.click(screen.getByRole('button', { name: 'Confirmar cancelación' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/cambió de estado/i);
  });
});
