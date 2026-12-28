/*
 * useTransicionViaje: la respuesta de `transicionarViajeCliente` siembra la caché del
 * seguimiento sin pisar con ausentes lo que ya se conocía (contrato tracer.59).
 */
import { describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ViajeSeguimiento } from '@/lib/contracts';
import { transicionarViajeCliente } from '@/lib/api/viajes';
import { conservarDatosConocidos, useTransicionViaje } from '@/features/viajes/useTransicionViaje';
import { viajeQueryKey } from '@/features/viajes/useViajeSeguimiento';

vi.mock('@/lib/api/viajes', () => ({ transicionarViajeCliente: vi.fn() }));

const CONOCIDO: ViajeSeguimiento = {
  id: 'viaje-3',
  hito: { estado: 'APROBADO', etiqueta: 'Servicio aprobado' },
  eta: null,
  incidencias: [],
  origen: 'CDMX · Vallejo',
  destinos: [{ nombre: 'Monterrey', fecha_cita: '2026-09-07T20:00:00Z' }],
  fecha_hora_servicio: '2026-09-07T08:30:00Z',
  tracto: { economico: 'T-1021', placas: '84-AF-2K' },
};

const CANCELADO: ViajeSeguimiento = {
  id: 'viaje-3',
  hito: { estado: 'CANCELADO_POR_CLIENTE', etiqueta: 'Servicio cancelado' },
  eta: null,
  incidencias: [],
};

describe('conservarDatosConocidos', () => {
  it('con los cuatro campos ausentes conserva los ya conocidos y toma el hito nuevo', () => {
    expect(conservarDatosConocidos(CONOCIDO, CANCELADO)).toEqual({
      ...CANCELADO,
      origen: CONOCIDO.origen,
      destinos: CONOCIDO.destinos,
      fecha_hora_servicio: CONOCIDO.fecha_hora_servicio,
      tracto: CONOCIDO.tracto,
    });
  });

  it('fecha_hora_servicio null equivale a ausente: no pisa la fecha conocida', () => {
    const resultado = conservarDatosConocidos(CONOCIDO, {
      ...CANCELADO,
      fecha_hora_servicio: null,
    });
    expect(resultado.fecha_hora_servicio).toBe('2026-09-07T08:30:00Z');
  });

  it('tracto null o ausente no pisa el tracto conocido', () => {
    expect(conservarDatosConocidos(CONOCIDO, { ...CANCELADO, tracto: null }).tracto).toEqual(
      CONOCIDO.tracto,
    );
    expect(conservarDatosConocidos(CONOCIDO, CANCELADO).tracto).toEqual(CONOCIDO.tracto);
  });

  it('un valor nuevo presente reemplaza al conocido', () => {
    const resultado = conservarDatosConocidos(CONOCIDO, {
      ...CANCELADO,
      origen: 'Toluca',
      destinos: [{ nombre: 'Laredo' }],
      fecha_hora_servicio: '2026-09-09T10:00:00Z',
    });
    expect(resultado).toMatchObject({
      origen: 'Toluca',
      destinos: [{ nombre: 'Laredo' }],
      fecha_hora_servicio: '2026-09-09T10:00:00Z',
    });
  });

  it('sin dato previo ni nuevo no inventa los campos', () => {
    const resultado = conservarDatosConocidos(undefined, CANCELADO);
    expect(resultado).toBe(CANCELADO);
    expect(conservarDatosConocidos({ ...CANCELADO }, CANCELADO)).not.toHaveProperty('origen');
  });
});

describe('useTransicionViaje', () => {
  it('al cancelar, la caché toma el hito nuevo y conserva origen, destinos, tracto y fecha', async () => {
    vi.mocked(transicionarViajeCliente).mockResolvedValueOnce(CANCELADO);
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    client.setQueryData(viajeQueryKey('viaje-3'), CONOCIDO);
    const wrapper = ({ children }: { readonly children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useTransicionViaje('viaje-3'), { wrapper });

    await act(() =>
      result.current.mutateAsync({ aEstado: 'CANCELADO_POR_CLIENTE', causa: 'Ya no lo necesito' }),
    );

    expect(client.getQueryData<ViajeSeguimiento>(viajeQueryKey('viaje-3'))).toMatchObject({
      hito: { estado: 'CANCELADO_POR_CLIENTE' },
      origen: 'CDMX · Vallejo',
      destinos: CONOCIDO.destinos,
      fecha_hora_servicio: '2026-09-07T08:30:00Z',
      tracto: CONOCIDO.tracto,
    });
  });
});
