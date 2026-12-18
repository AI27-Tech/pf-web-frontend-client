/*
 * ErrorState: para el cliente, un viaje ajeno y uno inexistente son el mismo 404
 * (DEC-132). La pantalla lo dice como "no encontrado", no como un fallo del sistema.
 */

import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ErrorState } from '@/components/ui/ErrorState';
import { ApiError } from '@/lib/api/errors';
import { renderConRouter } from '../support/router';

describe('ErrorState', () => {
  it('un 404 se presenta como "no encontrado", no como fallo', () => {
    render(<ErrorState error={new ApiError('noEncontrado', 'GET /viajes/x', 404, null)} />);

    expect(screen.getByRole('alert')).toHaveTextContent('No encontramos lo que buscas');
    expect(screen.queryByText('Algo se rompió')).toBeNull();
  });

  it('un error sin clasificar sigue siendo un fallo', () => {
    render(<ErrorState error={new ApiError('roto', 'GET /viajes/x', 500, null)} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Algo se rompió');
    expect(screen.getByRole('alert')).toHaveTextContent('Se registró el fallo.');
  });

  it('un servicio degradado se presenta como aviso, no como fallo del usuario', () => {
    render(<ErrorState error={new ApiError('degradado', 'GET /viajes/x', 503, null)} />);
    expect(screen.getByRole('alert')).toHaveTextContent('No podemos mostrar esto ahora mismo');
    expect(screen.queryByText('Algo se rompió')).toBeNull();
  });
  it('una sesión que ya no sirve (401) ofrece «Iniciar sesión» y lleva a /login', async () => {
    const user = userEvent.setup();
    renderConRouter(
      <ErrorState error={new ApiError('noAutorizado', 'GET /viajes/x', 401, null)} />,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('Vuelve a iniciar sesión.');
    await user.click(await screen.findByRole('button', { name: 'Iniciar sesión' }));
    expect(await screen.findByText('Destino /login')).toBeInTheDocument();
  });
  it('un corte de sesión (sesionFinalizada) también ofrece «Iniciar sesión»', async () => {
    renderConRouter(
      <ErrorState error={new ApiError('sesionFinalizada', 'La sesión finalizó.', 401, null)} />,
    );
    expect(await screen.findByRole('button', { name: 'Iniciar sesión' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Tu sesión no permite ver esto');
    expect(screen.getByRole('alert')).toHaveTextContent('Vuelve a iniciar sesión.');
    expect(screen.queryByText('Algo se rompió')).toBeNull();
  });
  it('un 403 con sesión vigente NO ofrece «Iniciar sesión»', async () => {
    renderConRouter(
      <ErrorState error={new ApiError('noAutorizado', 'GET /viajes/x', 403, null)} />,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('Tu sesión no permite ver esto');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Tu cuenta no tiene acceso a este contenido.',
    );
    expect(screen.queryByText(/Vuelve a iniciar sesión/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Iniciar sesión' })).toBeNull();
  });
  it('los demás errores no ofrecen «Iniciar sesión»', () => {
    render(<ErrorState error={new ApiError('roto', 'GET /viajes/x', 500, null)} />);
    expect(screen.queryByRole('button', { name: 'Iniciar sesión' })).toBeNull();
  });
});
