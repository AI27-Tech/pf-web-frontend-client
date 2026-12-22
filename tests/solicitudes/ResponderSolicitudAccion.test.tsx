/*
 * ResponderSolicitudAccion — rechazar la cotización y cancelar la solicitud (E10-HU-036,
 * E1-HU-002). Fija qué acción se ofrece en cada estado, el aviso de penalización solo con pago,
 * qué se manda (motivo opcional) y que un 409 no rompe la pantalla.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { EstadoSolicitud } from '@/lib/contracts';
import { ApiError } from '@/lib/api/errors';

const rechazarCotizacion = vi.fn();
const cancelarSolicitud = vi.fn();
vi.mock('@/lib/api/solicitudes', async () => {
  const real =
    await vi.importActual<typeof import('@/lib/api/solicitudes')>('@/lib/api/solicitudes');
  return {
    ...real,
    rechazarCotizacion: (...args: unknown[]) => rechazarCotizacion(...args),
    cancelarSolicitud: (...args: unknown[]) => cancelarSolicitud(...args),
  };
});

const { ResponderSolicitudAccion } =
  await import('@/features/solicitudes/ResponderSolicitudAccion');
const { renderConQuery } = await import('../support/query');

function montar(estado: EstadoSolicitud) {
  return renderConQuery(<ResponderSolicitudAccion solicitudId="solicitud-1" estado={estado} />);
}
const boton = (nombre: string) => screen.queryByRole('button', { name: nombre });

beforeEach(() => {
  rechazarCotizacion.mockReset();
  cancelarSolicitud.mockReset();
});
afterEach(() => vi.restoreAllMocks());

describe('ResponderSolicitudAccion — qué se ofrece', () => {
  it('COTIZADO ofrece rechazar la cotización y cancelar, como acciones distintas', () => {
    montar('COTIZADO');
    expect(boton('Rechazar cotización')).toBeInTheDocument();
    expect(boton('Cancelar solicitud')).toBeInTheDocument();
  });

  it.each(['SOLICITADO', 'PAGADO'] as const)('%s solo ofrece cancelar', (estado) => {
    montar(estado);
    expect(boton('Cancelar solicitud')).toBeInTheDocument();
    expect(boton('Rechazar cotización')).not.toBeInTheDocument();
  });

  it.each([
    'APROBADO',
    'RECHAZADO_POR_AI27',
    'RECHAZADO_POR_CLIENTE',
    'CANCELADO_POR_CLIENTE',
    'VENCIDA',
  ] as const)('%s no ofrece ninguna', (estado) => {
    montar(estado);
    expect(boton('Cancelar solicitud')).not.toBeInTheDocument();
    expect(boton('Rechazar cotización')).not.toBeInTheDocument();
  });
});

describe('ResponderSolicitudAccion — aviso al cancelar', () => {
  it('con pago hecho avisa de la penalización del 50 % antes de confirmar', async () => {
    montar('PAGADO');
    await userEvent.click(boton('Cancelar solicitud')!);
    expect(await screen.findByText(/penalización del 50 %/)).toBeInTheDocument();
  });

  it.each(['SOLICITADO', 'COTIZADO'] as const)('en %s dice que no cuesta', async (estado) => {
    montar(estado);
    await userEvent.click(boton('Cancelar solicitud')!);
    expect(await screen.findByText(/no tiene costo/)).toBeInTheDocument();
    expect(screen.queryByText(/penalización/)).not.toBeInTheDocument();
  });
});

describe('ResponderSolicitudAccion — qué se manda', () => {
  it('rechazar sin motivo no manda motivo', async () => {
    rechazarCotizacion.mockResolvedValue({ id: 'solicitud-1', estado: 'RECHAZADO_POR_CLIENTE' });
    montar('COTIZADO');
    await userEvent.click(boton('Rechazar cotización')!);
    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Rechazar cotización',
      }),
    );
    await waitFor(() => expect(rechazarCotizacion).toHaveBeenCalledTimes(1));
    expect(rechazarCotizacion).toHaveBeenCalledWith('solicitud-1', '');
    expect(cancelarSolicitud).not.toHaveBeenCalled();
  });

  it('cancelar manda el motivo que escribió la persona', async () => {
    cancelarSolicitud.mockResolvedValue({ id: 'solicitud-1', estado: 'CANCELADO_POR_CLIENTE' });
    montar('SOLICITADO');
    await userEvent.click(boton('Cancelar solicitud')!);
    await userEvent.type(await screen.findByRole('textbox'), 'Cambió el plan');
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar cancelación' }));
    await waitFor(() => expect(cancelarSolicitud).toHaveBeenCalledTimes(1));
    expect(cancelarSolicitud).toHaveBeenCalledWith('solicitud-1', 'Cambió el plan');
    expect(rechazarCotizacion).not.toHaveBeenCalled();
  });
});

describe('ResponderSolicitudAccion — errores', () => {
  it('un 409 se explica en el diálogo y no rompe la pantalla', async () => {
    cancelarSolicitud.mockRejectedValue(new ApiError('conflicto', 'POST', 409, null));
    montar('COTIZADO');
    await userEvent.click(boton('Cancelar solicitud')!);
    await userEvent.click(await screen.findByRole('button', { name: 'Confirmar cancelación' }));
    expect(await screen.findByText(/cambió de estado mientras decidías/)).toBeInTheDocument();
    expect(screen.queryByText('Algo se rompió')).not.toBeInTheDocument();
  });

  it('un 404 dice que la solicitud ya no está disponible', async () => {
    rechazarCotizacion.mockRejectedValue(new ApiError('noEncontrado', 'POST', 404, null));
    montar('COTIZADO');
    await userEvent.click(boton('Rechazar cotización')!);
    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Rechazar cotización',
      }),
    );
    expect(await screen.findByText(/No encontramos esta solicitud/)).toBeInTheDocument();
  });
});
