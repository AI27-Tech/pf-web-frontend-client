/*
 * avisosDeSolicitud — qué avisos ve el cliente (DEC-148 #53 a #57). `Solicitud.avisos` es un
 * `string[]` abierto: lo desconocido y lo interno se ignora.
 */
import { describe, expect, it } from 'vitest';
import type { Solicitud } from '@/lib/contracts';
import { avisosDeSolicitud } from '@/features/solicitudes/avisosSolicitud';

function solicitud(resto: Partial<Solicitud> = {}): Solicitud {
  return {
    id: 'solicitud-1',
    estado: 'COTIZADO',
    origen: 'Origen',
    destinos: [{ nombre: 'Destino' }],
    marca_penalizacion: false,
    avisos: [],
    creado_en: '2026-12-01T10:00:00Z',
    ...resto,
  };
}

const claves = (s: Solicitud) => avisosDeSolicitud(s).map((aviso) => aviso.clave);

describe('avisosDeSolicitud', () => {
  it('sin avisos no muestra nada', () => {
    expect(avisosDeSolicitud(solicitud())).toEqual([]);
  });

  it('muestra cotizacion_nueva y por_vencer, el más urgente primero', () => {
    expect(claves(solicitud({ avisos: ['cotizacion_nueva', 'por_vencer'] }))).toEqual([
      'por_vencer',
      'cotizacion_nueva',
    ]);
  });

  it('ignora los avisos que no conoce o que son de personal interno', () => {
    expect(
      claves(solicitud({ avisos: ['nueva', 'cancelacion_con_penalizacion', 'algo_futuro'] })),
    ).toEqual([]);
  });

  it('por_vencer cita el último día de vigencia', () => {
    const [aviso] = avisosDeSolicitud(
      solicitud({
        avisos: ['por_vencer'],
        cotizacion: {
          version: 1,
          monto: '100.00',
          moneda: 'MXN',
          fecha_hora_servicio: '2026-12-20T15:00:00Z',
          entregada_en: '2026-12-01T16:00:00Z',
          vigente_hasta: '2026-12-17',
        },
      }),
    );
    expect(aviso?.texto).toContain('17 de diciembre de 2026');
  });

  it('el rechazo de AI27 lleva el motivo', () => {
    const [aviso] = avisosDeSolicitud(
      solicitud({
        estado: 'RECHAZADO_POR_AI27',
        avisos: ['rechazo_de_ai27'],
        motivo_rechazo: 'Sin cobertura en la ruta',
      }),
    );
    expect(aviso?.clave).toBe('rechazo_de_ai27');
    expect(aviso?.texto).toContain('Sin cobertura en la ruta');
  });

  it('muestra el motivo del rechazo aunque el aviso no venga', () => {
    expect(claves(solicitud({ estado: 'RECHAZADO_POR_AI27', motivo_rechazo: 'x' }))).toEqual([
      'rechazo_de_ai27',
    ]);
  });
});
