/*
 * listHistorial: solicitudes y viajes en UN solo listado (E2-HU-011 V2, DEC-148 #3, #32, #72).
 *
 * Lo que se prueba es la COMBINACIÓN, no la red: `listViajes` y `listSolicitudes` se sustituyen
 * por dobles. Reglas afirmadas:
 *   - sin filtro se piden las dos listas y las solicitudes van primero;
 *   - una solicitud `APROBADO` nunca es fila: su viaje ya existe y es el que se muestra;
 *   - si llegan una solicitud y un viaje con el mismo id, gana el viaje (sin duplicados);
 *   - con filtro solo se consulta la lista que puede tener ese estado, y el filtro viaja al
 *     servidor (nunca se filtra en el navegador);
 *   - si una de las dos lecturas falla, falla el historial: no se muestra una lista incompleta
 *     como si fuera completa.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Solicitud, ViajeResumen } from '@/lib/contracts';
import { esSolicitud } from '@/lib/api/historial';

const listViajes = vi.fn();
const listSolicitudes = vi.fn();
vi.mock('@/lib/api/viajes', () => ({ listViajes: (...a: unknown[]) => listViajes(...a) }));
vi.mock('@/lib/api/solicitudes', () => ({
  listSolicitudes: (...a: unknown[]) => listSolicitudes(...a),
}));

const { listHistorial } = await import('@/lib/api/historial');

function solicitud(id: string, estado: Solicitud['estado'], origen = `Origen ${id}`): Solicitud {
  return {
    id,
    estado,
    origen,
    destinos: [{ nombre: 'Destino' }],
    marca_penalizacion: false,
    avisos: [],
    creado_en: '2026-12-01T12:00:00Z',
  };
}

function viaje(id: string, estado: ViajeResumen['estado']): ViajeResumen {
  return { id, estado, origen: `Origen ${id}` };
}

beforeEach(() => {
  listViajes.mockReset().mockResolvedValue([]);
  listSolicitudes.mockReset().mockResolvedValue([]);
});

describe('listHistorial — sin filtro', () => {
  it('pide las dos listas, sin estado, y pone las solicitudes primero', async () => {
    listSolicitudes.mockResolvedValue([
      solicitud('s-1', 'SOLICITADO'),
      solicitud('s-2', 'COTIZADO'),
    ]);
    listViajes.mockResolvedValue([viaje('v-1', 'EN_TRANSITO'), viaje('v-2', 'CERRADO')]);

    const filas = await listHistorial();

    expect(listSolicitudes).toHaveBeenCalledWith({}, undefined);
    expect(listViajes).toHaveBeenCalledWith({}, undefined);
    expect(filas.map((f) => f.id)).toStrictEqual(['s-1', 's-2', 'v-1', 'v-2']);
    expect(filas.map(esSolicitud)).toStrictEqual([true, true, false, false]);
  });

  it('una solicitud APROBADO no es fila: su viaje ya existe y es el que se muestra', async () => {
    listSolicitudes.mockResolvedValue([
      solicitud('viaje-4', 'APROBADO'),
      solicitud('s-1', 'PAGADO'),
    ]);
    listViajes.mockResolvedValue([viaje('viaje-4', 'ASIGNADO')]);

    const filas = await listHistorial();

    expect(filas.map((f) => f.id)).toStrictEqual(['s-1', 'viaje-4']);
    const fila = filas.find((f) => f.id === 'viaje-4');
    expect(fila).toBeDefined();
    expect(esSolicitud(fila!)).toBe(false);
  });

  it('con el mismo id en solicitud y viaje gana el viaje: sin filas duplicadas', async () => {
    listSolicitudes.mockResolvedValue([solicitud('x', 'PAGADO')]);
    listViajes.mockResolvedValue([viaje('x', 'APROBADO')]);

    const filas = await listHistorial();

    expect(filas).toHaveLength(1);
    expect(esSolicitud(filas[0]!)).toBe(false);
  });

  it('mantiene las solicitudes que cerraron sin llegar a viaje', async () => {
    listSolicitudes.mockResolvedValue([
      solicitud('s-1', 'RECHAZADO_POR_CLIENTE'),
      solicitud('s-2', 'VENCIDA'),
      solicitud('s-3', 'CANCELADO_POR_CLIENTE'),
      solicitud('s-4', 'RECHAZADO_POR_AI27'),
    ]);

    const filas = await listHistorial();

    expect(filas.map((f) => f.estado)).toStrictEqual([
      'RECHAZADO_POR_CLIENTE',
      'VENCIDA',
      'CANCELADO_POR_CLIENTE',
      'RECHAZADO_POR_AI27',
    ]);
  });

  it('la fila de solicitud lleva solo lo que pinta el historial', async () => {
    listSolicitudes.mockResolvedValue([solicitud('s-1', 'COTIZADO', 'CDMX')]);

    const [fila] = await listHistorial();

    expect(fila).toStrictEqual({
      tipo: 'solicitud',
      id: 's-1',
      estado: 'COTIZADO',
      origen: 'CDMX',
      destinos: [{ nombre: 'Destino' }],
      tracto: undefined,
      fecha_hora_servicio: undefined,
      cotizacion: null,
    });
  });

  it('la fila de solicitud conserva la lista de destinos y el tracto del contrato', async () => {
    listSolicitudes.mockResolvedValue([
      {
        ...solicitud('s-1', 'SOLICITADO'),
        destinos: [{ nombre: 'Parada' }, { nombre: 'Final' }],
        tracto: { placas: '18-PA-4J', economico: 'T-1171', marca: 'Kenworth' },
        fecha_hora_servicio: '2026-12-14T14:00:00Z',
      },
    ]);

    const [fila] = await listHistorial();

    expect(fila).toMatchObject({
      destinos: [{ nombre: 'Parada' }, { nombre: 'Final' }],
      tracto: { placas: '18-PA-4J', economico: 'T-1171', marca: 'Kenworth' },
      fecha_hora_servicio: '2026-12-14T14:00:00Z',
    });
  });
});

describe('listHistorial — con filtro por estado (el filtro es del servidor)', () => {
  it('un estado solo de viaje (EN_TRANSITO) no consulta solicitudes', async () => {
    listViajes.mockResolvedValue([viaje('v-1', 'EN_TRANSITO')]);

    await listHistorial('EN_TRANSITO');

    expect(listSolicitudes).not.toHaveBeenCalled();
    expect(listViajes).toHaveBeenCalledWith({ estado: 'EN_TRANSITO' }, undefined);
  });

  it('un estado solo de solicitud (COTIZADO) no consulta viajes', async () => {
    listSolicitudes.mockResolvedValue([solicitud('s-1', 'COTIZADO')]);

    const filas = await listHistorial('COTIZADO');

    expect(listViajes).not.toHaveBeenCalled();
    expect(listSolicitudes).toHaveBeenCalledWith({ estado: 'COTIZADO' }, undefined);
    expect(filas.map((f) => f.id)).toStrictEqual(['s-1']);
  });

  it('CANCELADO_POR_CLIENTE existe en las dos: trae solicitudes y viajes cancelados', async () => {
    listSolicitudes.mockResolvedValue([solicitud('s-1', 'CANCELADO_POR_CLIENTE')]);
    listViajes.mockResolvedValue([viaje('v-1', 'CANCELADO_POR_CLIENTE')]);

    const filas = await listHistorial('CANCELADO_POR_CLIENTE');

    expect(listSolicitudes).toHaveBeenCalledWith({ estado: 'CANCELADO_POR_CLIENTE' }, undefined);
    expect(listViajes).toHaveBeenCalledWith({ estado: 'CANCELADO_POR_CLIENTE' }, undefined);
    expect(filas.map((f) => f.id)).toStrictEqual(['s-1', 'v-1']);
  });

  it('APROBADO solo consulta viajes: la solicitud aprobada ya es viaje', async () => {
    listViajes.mockResolvedValue([viaje('v-1', 'APROBADO')]);

    await listHistorial('APROBADO');

    expect(listSolicitudes).not.toHaveBeenCalled();
    expect(listViajes).toHaveBeenCalledWith({ estado: 'APROBADO' }, undefined);
  });
});

describe('listHistorial — fallos', () => {
  it('si falla la lectura de solicitudes, falla el historial', async () => {
    listSolicitudes.mockRejectedValue(new Error('solicitudes caído'));
    listViajes.mockResolvedValue([viaje('v-1', 'EN_TRANSITO')]);

    await expect(listHistorial()).rejects.toThrow('solicitudes caído');
  });

  it('si falla la lectura de viajes, falla el historial', async () => {
    listViajes.mockRejectedValue(new Error('viajes caído'));

    await expect(listHistorial()).rejects.toThrow('viajes caído');
  });
});
