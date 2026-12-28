/*
 * Página inexistente del portal: debe dejar una salida al historial.
 */
import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { Route } from '@/routes/__root';
import { renderConRouter } from '../support/router';

describe('notFoundComponent del portal', () => {
  it('ofrece «Ir al historial» con enlace a /viajes', async () => {
    const NotFound = Route.options.notFoundComponent as () => React.JSX.Element;
    renderConRouter(<NotFound />);
    const enlace = await screen.findByRole('link', { name: 'Ir al historial' });
    expect(enlace).toHaveAttribute('href', '/viajes');
  });
});
