/*
 * ActivarEmergenciaAccion: activación con nota opcional (E9-T9, DEC-027 #4, #6 y #7; DEC-168).
 *
 * El caso se crea primero y la nota se envía después sobre el caso devuelto. El carril de API se
 * sustituye por dobles: se fija QUÉ se envía y cuándo, no la pila HTTP.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AVISO_EMERGENCIA_MS } from '@/lib/constants';
import type { EmergenciaCliente } from '@/lib/contracts';

const listEmergencias = vi.fn();
const activarEmergencia = vi.fn();
const agregarNotaEmergencia = vi.fn();
vi.mock('@/lib/api/emergencias', () => ({
  listEmergencias: (...args: unknown[]) => listEmergencias(...args),
  activarEmergencia: (...args: unknown[]) => activarEmergencia(...args),
  agregarNotaEmergencia: (...args: unknown[]) => agregarNotaEmergencia(...args),
}));

const { ActivarEmergenciaAccion } = await import('@/features/viajes/ActivarEmergenciaAccion');
const { renderConQuery } = await import('../support/query');

const CASO_NUEVO: EmergenciaCliente = {
  id: 'emg-nuevo',
  estado: 'abierta',
  activada_en: '2026-10-23T14:05:00Z',
};

async function abrirYActivar(
  user: ReturnType<typeof userEvent.setup>,
  nota?: string,
): Promise<void> {
  await user.click(await screen.findByRole('button', { name: 'Activar emergencia' }));
  if (nota !== undefined) await user.type(screen.getByLabelText(/Nota de emergencia/), nota);
  await user.click(screen.getByRole('button', { name: 'Activar ahora' }));
}

beforeEach(() => {
  listEmergencias.mockReset().mockResolvedValue({ emergencia_activa: false, casos: [] });
  activarEmergencia.mockReset().mockResolvedValue(CASO_NUEVO);
  agregarNotaEmergencia.mockReset().mockResolvedValue(undefined);
});

describe('ActivarEmergenciaAccion: confirmación anunciada', () => {
  it('al activar sin nota muestra la confirmación como status, aunque el botón ya no se renderice', async () => {
    const user = userEvent.setup();
    listEmergencias
      .mockResolvedValueOnce({ emergencia_activa: false, casos: [] })
      .mockResolvedValue({ emergencia_activa: true, casos: [] });
    renderConQuery(<ActivarEmergenciaAccion viajeId="viaje-1" estadoViaje="EN_TRANSITO" />);
    await abrirYActivar(user);
    const aviso = await screen.findByRole('status');
    expect(aviso).toHaveTextContent('Emergencia activada. El equipo de AI27 fue notificado.');
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Activar emergencia' })).toBeNull(),
    );
    expect(screen.getByRole('status')).toBeVisible();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('la confirmación completa se oculta sola tras unos segundos', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      renderConQuery(<ActivarEmergenciaAccion viajeId="viaje-1" estadoViaje="EN_TRANSITO" />);
      await abrirYActivar(user);
      expect(await screen.findByRole('status')).toBeVisible();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(AVISO_EMERGENCIA_MS + 100);
      });
      expect(screen.queryByRole('status')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
  it('la advertencia de nota no guardada NO se oculta sola', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      agregarNotaEmergencia.mockRejectedValueOnce(new Error('boom'));
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      renderConQuery(<ActivarEmergenciaAccion viajeId="viaje-1" estadoViaje="EN_TRANSITO" />);
      await abrirYActivar(user, 'sin señal');
      await screen.findByText(/La emergencia ya se activó/);
      await user.click(screen.getByRole('button', { name: 'Cerrar' }));
      expect(await screen.findByRole('alert')).toHaveTextContent('tu nota no se guardó');
      await act(async () => {
        await vi.advanceTimersByTimeAsync(AVISO_EMERGENCIA_MS * 2);
      });
      expect(screen.getByRole('alert')).toHaveTextContent('tu nota no se guardó');
    } finally {
      vi.useRealTimers();
    }
  });
  it('con nota guardada también confirma', async () => {
    const user = userEvent.setup();
    renderConQuery(<ActivarEmergenciaAccion viajeId="viaje-1" estadoViaje="EN_TRANSITO" />);
    await abrirYActivar(user, 'unidad detenida');
    expect(await screen.findByRole('status')).toHaveTextContent('Emergencia activada.');
  });
  it('si la nota falla no anuncia un éxito completo', async () => {
    agregarNotaEmergencia.mockRejectedValueOnce(new Error('boom'));
    const user = userEvent.setup();
    renderConQuery(<ActivarEmergenciaAccion viajeId="viaje-1" estadoViaje="EN_TRANSITO" />);
    await abrirYActivar(user, 'sin señal');
    await screen.findByText(/La emergencia ya se activó/);
    expect(screen.queryByRole('status')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Cerrar' }));
    const aviso = await screen.findByRole('alert');
    expect(aviso).toHaveTextContent('tu nota no se guardó');
    expect(screen.queryByRole('status')).toBeNull();
  });
  it('si el reintento de la nota funciona, confirma por completo', async () => {
    agregarNotaEmergencia.mockRejectedValueOnce(new Error('boom'));
    const user = userEvent.setup();
    renderConQuery(<ActivarEmergenciaAccion viajeId="viaje-1" estadoViaje="EN_TRANSITO" />);
    await abrirYActivar(user, 'sin señal');
    await screen.findByText(/La emergencia ya se activó/);
    await user.click(screen.getByRole('button', { name: 'Reintentar nota' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Emergencia activada.');
  });
  it('si activar falla, no hay confirmación', async () => {
    activarEmergencia.mockRejectedValue(new Error('boom'));
    const user = userEvent.setup();
    renderConQuery(<ActivarEmergenciaAccion viajeId="viaje-1" estadoViaje="EN_TRANSITO" />);
    await abrirYActivar(user);
    await screen.findByText('No pudimos activar la emergencia. Intenta de nuevo.');
    expect(screen.queryByText(/El equipo de AI27 fue notificado/)).toBeNull();
  });
});

describe('ActivarEmergenciaAccion: el modal no se cierra con el envío en curso', () => {
  function pendiente<T>() {
    let resolver!: (valor: T) => void;
    let rechazar!: (error: unknown) => void;
    const promesa = new Promise<T>((res, rej) => {
      resolver = res;
      rechazar = rej;
    });
    return { promesa, resolver, rechazar };
  }

  it('con la nota en vuelo, «Cancelar», Escape y la × no cierran; si falla, ofrece reintentar', async () => {
    const nota = pendiente<undefined>();
    agregarNotaEmergencia.mockReturnValue(nota.promesa);
    const user = userEvent.setup();
    renderConQuery(<ActivarEmergenciaAccion viajeId="viaje-1" estadoViaje="EN_TRANSITO" />);
    await abrirYActivar(user, 'sin señal');
    await waitFor(() => expect(agregarNotaEmergencia).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: /cerrar/i })).toBeNull();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBeVisible();
    await act(async () => {
      nota.rechazar(new Error('boom'));
      await nota.promesa.catch(() => undefined);
    });
    expect(await screen.findByText(/La emergencia ya se activó/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Reintentar nota' })).toBeVisible();
  });

  it('con la activación en vuelo, «Cancelar» está deshabilitado y Escape no cierra', async () => {
    const activacion = pendiente<EmergenciaCliente>();
    activarEmergencia.mockReturnValue(activacion.promesa);
    const user = userEvent.setup();
    renderConQuery(<ActivarEmergenciaAccion viajeId="viaje-1" estadoViaje="EN_TRANSITO" />);
    await abrirYActivar(user);
    await waitFor(() => expect(activarEmergencia).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBeVisible();
    await act(async () => {
      activacion.resolver(CASO_NUEVO);
      await activacion.promesa;
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Emergencia activada.');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('ActivarEmergenciaAccion: nota opcional al activar', () => {
  it('sin nota activa y no envía ninguna', async () => {
    const user = userEvent.setup();
    renderConQuery(<ActivarEmergenciaAccion viajeId="viaje-1" estadoViaje="EN_TRANSITO" />);
    await abrirYActivar(user);

    await waitFor(() => expect(activarEmergencia).toHaveBeenCalledTimes(1));
    expect(agregarNotaEmergencia).not.toHaveBeenCalled();
  });

  it('una nota de solo espacios NO se envía', async () => {
    const user = userEvent.setup();
    renderConQuery(<ActivarEmergenciaAccion viajeId="viaje-1" estadoViaje="EN_TRANSITO" />);
    await abrirYActivar(user, '    ');

    await waitFor(() => expect(activarEmergencia).toHaveBeenCalledTimes(1));
    expect(agregarNotaEmergencia).not.toHaveBeenCalled();
  });

  it('con nota, activa primero y la envía recortada al caso devuelto', async () => {
    const user = userEvent.setup();
    renderConQuery(<ActivarEmergenciaAccion viajeId="viaje-1" estadoViaje="EN_TRANSITO" />);
    await abrirYActivar(user, '  unidad detenida  ');

    await waitFor(() => expect(agregarNotaEmergencia).toHaveBeenCalledTimes(1));
    expect(agregarNotaEmergencia).toHaveBeenCalledWith('viaje-1', 'emg-nuevo', {
      cuerpo: 'unidad detenida',
    });
    expect(activarEmergencia.mock.invocationCallOrder[0]).toBeLessThan(
      agregarNotaEmergencia.mock.invocationCallOrder[0] as number,
    );
  });

  it('el campo admite hasta 1000 caracteres', async () => {
    const user = userEvent.setup();
    renderConQuery(<ActivarEmergenciaAccion viajeId="viaje-1" estadoViaje="EN_TRANSITO" />);
    await user.click(await screen.findByRole('button', { name: 'Activar emergencia' }));
    expect(screen.getByLabelText(/Nota de emergencia/)).toHaveAttribute('maxlength', '1000');
  });

  it('si la nota falla, el caso ya existe: avisa y reintenta SOLO la nota', async () => {
    agregarNotaEmergencia.mockRejectedValueOnce(new Error('boom'));
    const user = userEvent.setup();
    renderConQuery(<ActivarEmergenciaAccion viajeId="viaje-1" estadoViaje="EN_TRANSITO" />);
    await abrirYActivar(user, 'sin señal');

    expect(await screen.findByText(/La emergencia ya se activó/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Reintentar nota' }));

    await waitFor(() => expect(agregarNotaEmergencia).toHaveBeenCalledTimes(2));
    expect(agregarNotaEmergencia).toHaveBeenLastCalledWith('viaje-1', 'emg-nuevo', {
      cuerpo: 'sin señal',
    });
    expect(activarEmergencia).toHaveBeenCalledTimes(1);
  });

  it('si activar falla, no se envía la nota', async () => {
    activarEmergencia.mockRejectedValue(new Error('boom'));
    const user = userEvent.setup();
    renderConQuery(<ActivarEmergenciaAccion viajeId="viaje-1" estadoViaje="EN_TRANSITO" />);
    await abrirYActivar(user, 'sin señal');

    expect(
      await screen.findByText('No pudimos activar la emergencia. Intenta de nuevo.'),
    ).toBeVisible();
    expect(agregarNotaEmergencia).not.toHaveBeenCalled();
  });
});
