/*
 * Cliente API de la solicitud: qué ruta y qué cuerpo manda. La organización sale del token, así
 * que nada de esto lleva `cliente_id` ni `tenantId`.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const post = vi.fn();
const get = vi.fn();
vi.mock('@/lib/api/client', () => ({
  api: {
    get: (...args: unknown[]) => get(...args),
    post: (...args: unknown[]) => post(...args),
  },
}));

const { cancelarSolicitud, obtenerSolicitud, rechazarCotizacion } =
  await import('@/lib/api/solicitudes');

beforeEach(() => {
  get.mockReset().mockResolvedValue({});
  post.mockReset().mockResolvedValue({});
});

describe('obtenerSolicitud', () => {
  it('lee GET /solicitudes/{id} sin tenant', async () => {
    await obtenerSolicitud('solicitud-1');
    expect(get).toHaveBeenCalledWith('/solicitudes/solicitud-1', {});
  });
});

describe('rechazarCotizacion y cancelarSolicitud', () => {
  it('rechazar usa rechazo-cotizacion y cancelar usa cancelacion', async () => {
    await rechazarCotizacion('s-1');
    await cancelarSolicitud('s-1');
    expect(post.mock.calls[0]?.[0]).toBe('/solicitudes/s-1/rechazo-cotizacion');
    expect(post.mock.calls[1]?.[0]).toBe('/solicitudes/s-1/cancelacion');
  });

  it('sin motivo (o en blanco) no manda cuerpo', async () => {
    await rechazarCotizacion('s-1');
    await cancelarSolicitud('s-1', '   ');
    expect(post.mock.calls[0]?.[1]).toBeUndefined();
    expect(post.mock.calls[1]?.[1]).toBeUndefined();
  });

  it('con motivo lo manda recortado y nada más', async () => {
    await cancelarSolicitud('s-1', '  ya no lo necesito ');
    expect(post.mock.calls[0]?.[1]).toEqual({ motivo: 'ya no lo necesito' });
  });
});
