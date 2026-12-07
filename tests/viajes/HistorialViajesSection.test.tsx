/*
 * HistorialViajesSection: la composicion de la pantalla.
 *
 */

import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import type { ViajeResumen } from '@/lib/contracts';
import { HistorialViajesSection } from '@/features/viajes/historial/HistorialViajesSection';
import { renderConRouter } from '../support/router';

vi.mock('@/lib/api/viajes', () => ({
  getViaje: vi.fn(() =>
    Promise.resolve({
      id: 'viaje-1',
      hito: { estado: 'EN_TRANSITO', etiqueta: 'En tránsito' },
      eta: null,
      incidencias: [],
    }),
  ),
}));
vi.mock('@/lib/api/emergencias', () => ({
  listEmergencias: vi.fn(() => Promise.resolve({ emergencia_activa: false, casos: [] })),
}));

vi.mock('@/lib/api/solicitudes', () => ({
  listSolicitudes: vi.fn(() => Promise.resolve([])),
}));

const viajes: readonly ViajeResumen[] = [
  {
    id: 'viaje-1',
    estado: 'EN_TRANSITO',
    origen: 'CDMX',
  },
];

describe('HistorialViajesSection', () => {
  it('tiene un unico encabezado de nivel 1 con el titulo de la pantalla', async () => {
    renderConRouter(<HistorialViajesSection viajes={viajes} />);
    await screen.findByRole('heading', { level: 1 });

    const encabezados = screen.getAllByRole('heading', { level: 1 });
    expect(encabezados).toHaveLength(1);
    expect(encabezados[0]).toHaveTextContent('Historial de Viajes');
  });

  it('lee en orden: titulo, luego pestañas, luego tabla', async () => {
    renderConRouter(<HistorialViajesSection viajes={viajes} />);

    // Hasta que toda la información llega solo se ve el esqueleto.
    const titulo = await screen.findByRole('heading', { level: 1 });
    const pestanas = await screen.findByRole('tablist', { name: 'Filtrar viajes por estado' });
    const tabla = screen.getByRole('table');

    expect(titulo.compareDocumentPosition(pestanas)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(pestanas.compareDocumentPosition(tabla)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('ya no ofrece el enlace "Solicitar servicio"', async () => {
    renderConRouter(<HistorialViajesSection viajes={viajes} />);
    await screen.findByRole('heading', { level: 1 });

    expect(screen.queryByRole('link', { name: /Solicitar servicio/i })).not.toBeInTheDocument();
  });
});
