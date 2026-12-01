/*
 * Wrapper de transición del cliente (cancelar), E1-HU-002 / E9-T7 (AI27-26).
 *
 * Qué se prueba aquí (COMPORTAMIENTO del transporte):
 *   - `transicionarViajeCliente` pega a `POST /viajes/{id}/transiciones-cliente` con el
 *     cuerpo del contrato `TransicionEntrada = { a_estado, causa }`.
 *   - La única acción del cliente es cancelar: manda `a_estado=CANCELADO_POR_CLIENTE`
 *     (ya no puede rechazar el servicio asignado, DEC-148 #14). El `causa` SIEMPRE viaja
 *     (es obligatorio, DEC-111).
 *   - Devuelve el `ViajeSeguimiento` que responde el servidor, tal cual (sin segundo GET).
 *
 * El `api` se sustituye por un doble: estas pruebas fijan QUÉ se envía y qué se
 * devuelve, no la pila HTTP real (esa tiene sus propias pruebas).
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ViajeSeguimiento } from '@/lib/contracts';

const post = vi.fn();
const get = vi.fn();
vi.mock('@/lib/api/client', () => ({ api: { get, post } }));

const { transicionarViajeCliente } = await import('@/lib/api/viajes');

beforeEach(() => {
  post.mockReset();
  get.mockReset();
});

function seguimiento(estado: string, etiqueta: string): ViajeSeguimiento {
  return { id: 'viaje-1', hito: { estado, etiqueta }, eta: null, incidencias: [] };
}

describe('transicionarViajeCliente (E9-T7)', () => {
  it('cancelar manda a_estado=CANCELADO_POR_CLIENTE y el motivo en el CUERPO', async () => {
    post.mockResolvedValueOnce(seguimiento('CANCELADO_POR_CLIENTE', 'Servicio cancelado'));

    await transicionarViajeCliente(
      'viaje-1',
      'CANCELADO_POR_CLIENTE',
      'Ya no necesito el servicio',
    );

    expect(post).toHaveBeenCalledWith('/viajes/viaje-1/transiciones-cliente', {
      a_estado: 'CANCELADO_POR_CLIENTE',
      causa: 'Ya no necesito el servicio',
    });
  });

  it('devuelve el ViajeSeguimiento del servidor tal cual (para refrescar sin otro GET)', async () => {
    const devuelto = seguimiento('CANCELADO_POR_CLIENTE', 'Servicio cancelado');
    post.mockResolvedValueOnce(devuelto);

    const resultado = await transicionarViajeCliente('viaje-1', 'CANCELADO_POR_CLIENTE', 'motivo');

    expect(resultado).toEqual(devuelto);
    // No hay segundo GET: el único viaje por la red es el POST.
    expect(get).not.toHaveBeenCalled();
  });
});
