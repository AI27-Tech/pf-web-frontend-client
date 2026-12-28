/*
 * El Historial de Viajes, contra el `bff` simulado.
 *
 */

import { expect, test, type Locator, type Page } from '@playwright/test';
import { goTo, login } from './support/login';

function pestana(page: Page, nombre: string | RegExp): Locator {
  return page.getByRole('tab', { name: nombre });
}

test.describe('historial · contenido', () => {
  test('muestra el encabezado, las pestañas por estado y la tabla', async ({ page }) => {
    await login(page);
    await goTo(page, '/viajes');

    await expect(
      page.getByRole('heading', { name: 'Historial de Viajes', level: 1 }),
    ).toBeVisible();
    await expect(page.getByText(/Consulta los registros detallados/i)).toBeVisible();

    // 15 viajes y 6 solicitudes que aún no son viaje.
    await expect(page.getByRole('tab')).toHaveText([
      'Todos 21',
      'Solicitado 6',
      'Confirmado 2',
      'En tránsito 7',
      'Entregado 2',
    ]);
    await expect(pestana(page, 'Todos 21')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('Rango de fechas')).toHaveCount(0);
    await expect(
      page.getByRole('searchbox', { name: 'Buscar viaje por ID, origen, destino o tracto' }),
    ).toBeVisible();

    await expect(page.getByRole('table')).toBeVisible();
  });

  test('ya no ofrece el enlace "Solicitar servicio" de la pantalla anterior', async ({ page }) => {
    await login(page);
    await goTo(page, '/viajes');
    await expect(page.getByRole('table')).toBeVisible();

    // Se acota al contenido principal: el sidebar conserva su "Solicitar Servicio",
    // que es navegacion y no la accion que la pantalla anterior tenia en el cuerpo.
    await expect(
      page.getByRole('main').getByRole('link', { name: 'Solicitar servicio', exact: true }),
    ).toHaveCount(0);
  });

  test('pinta los chips de estado del contrato: Cerrado y Cancelado', async ({ page }) => {
    await login(page);
    await goTo(page, '/viajes');
    await expect(page.getByRole('table')).toBeVisible();

    // Se acota a la tabla para no confundir el chip con una pestaña.
    const tabla = page.getByRole('table');
    // Las solicitudes van primero: los cerrados y cancelados (viaje-6 y viaje-7) quedan en la
    // página 2.
    await page.getByRole('button', { name: 'Next page' }).click();
    await expect(tabla.getByText('Cerrado').first()).toBeVisible();
    await expect(tabla.getByText('Cancelado').first()).toBeVisible();
  });
});

test.describe('historial · destino, tracto y fecha', () => {
  test('las columnas muestran destino, tracto y fecha, y «—» donde no hay dato', async ({
    page,
  }) => {
    await login(page);
    await goTo(page, '/viajes');
    const tabla = page.getByRole('table');
    await expect(tabla).toBeVisible();

    // viaje-1 trae los tres datos; viaje-3, tracto null; viaje-4, tracto ausente y fecha null.
    const completo = tabla
      .getByRole('row')
      .filter({ has: page.getByRole('link', { name: 'viaje-1', exact: true }) });
    await expect(completo).toContainText('Monterrey · Apodaca');
    await expect(completo).toContainText('T-1021 · 84-AF-2K');
    await expect(completo).toContainText(/7 sep 2026/);
    await expect(completo.getByText('Sin dato')).toHaveCount(0);

    const sinTracto = tabla
      .getByRole('row')
      .filter({ has: page.getByRole('link', { name: 'viaje-3', exact: true }) });
    await expect(sinTracto.getByText('Sin dato')).toHaveCount(1);

    const sinTractoNiFecha = tabla
      .getByRole('row')
      .filter({ has: page.getByRole('link', { name: 'viaje-4', exact: true }) });
    await expect(sinTractoNiFecha.getByText('Sin dato')).toHaveCount(2);
  });

  test('busca por destino y por tracto', async ({ page }) => {
    await login(page);
    await goTo(page, '/viajes');
    const tabla = page.getByRole('table');
    const buscador = page.getByRole('searchbox', {
      name: 'Buscar viaje por ID, origen, destino o tracto',
    });
    await expect(tabla).toBeVisible();

    await buscador.fill('Colombia');
    await expect(tabla.locator('tbody tr')).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'viaje-4', exact: true })).toBeVisible();

    await buscador.fill('T-1034');
    await expect(tabla.locator('tbody tr')).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'viaje-2', exact: true })).toBeVisible();

    await buscador.fill('no-existe');
    await expect(
      page.getByText('Ningún viaje coincide con "no-existe" en esta pestaña.'),
    ).toBeVisible();
  });
});

test.describe('historial · crece hasta 10 y despues pagina', () => {
  test('con las 21 filas del mock muestra 10 y pasa a otras dos paginas (10 y 1)', async ({
    page,
  }) => {
    await login(page);
    await goTo(page, '/viajes');
    const tabla = page.getByRole('table');
    const paginacion = page.getByRole('navigation', { name: 'Pagination' });
    await expect(tabla.locator('tbody tr')).toHaveCount(10);

    // Conteo y paginas siempre visibles; hay una segunda pagina.
    await expect(paginacion).toContainText('1–10 of 21');
    await expect(paginacion.getByRole('button', { name: 'Page 1' })).toBeVisible();
    await expect(paginacion.getByRole('button', { name: 'Page 2' })).toBeVisible();

    // La tabla crece con sus filas y la paginacion queda justo debajo: no se estira al
    // alto de la pantalla dejando un hueco entre ambas.
    const cajaTabla = await tabla.boundingBox();
    const cajaPaginacion = await paginacion.boundingBox();
    expect(cajaTabla).not.toBeNull();
    expect(cajaPaginacion).not.toBeNull();
    const huecoPx = cajaPaginacion!.y - (cajaTabla!.y + cajaTabla!.height);
    expect(huecoPx).toBeGreaterThanOrEqual(0);
    expect(huecoPx).toBeLessThan(48);

    await page.getByRole('button', { name: 'Next page' }).click();
    await expect(paginacion).toContainText('11–20 of 21');
    await expect(tabla.locator('tbody tr')).toHaveCount(10);
    await expect(page.getByRole('link', { name: 'viaje-5', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'viaje-1', exact: true })).toHaveCount(0);
  });
});

test.describe('historial · pestañas por estado', () => {
  test('elegir "Entregado" filtra la lista y la URL lleva la pestaña', async ({ page }) => {
    await login(page);
    await goTo(page, '/viajes');
    await expect(page.getByRole('table')).toBeVisible();

    const tabla = page.getByRole('table');
    await expect(tabla.getByText('En tránsito').first()).toBeVisible();

    await pestana(page, /^Entregado/).click();
    await expect(page).toHaveURL(/[?&]estado=entregado/);
    await expect(pestana(page, /^Entregado/)).toHaveAttribute('aria-selected', 'true');
    // Entregado = CERRADO (viaje-6, viaje-8): dos filas, ninguna "En tránsito".
    await expect(tabla.locator('tbody tr')).toHaveCount(2);
    await expect(tabla.getByText('En tránsito')).toHaveCount(0);
    await expect(tabla.getByText('Cerrado').first()).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Pagination' })).toContainText('1–2 of 2');
  });

  test('"En tránsito" agrupa varios estados del contrato y excluye cerrados y cancelados', async ({
    page,
  }) => {
    await login(page);
    await goTo(page, '/viajes?estado=en-transito');
    await expect(page.getByRole('table')).toBeVisible();

    const tabla = page.getByRole('table');
    await expect(tabla.locator('tbody tr')).toHaveCount(7);
    await expect(tabla.getByText('Cerrado')).toHaveCount(0);
    await expect(tabla.getByText('Cancelado')).toHaveCount(0);
    await expect(tabla.getByText('En descarga')).toBeVisible();
  });
});

test.describe('historial · tema oscuro', () => {
  // El tema lo conmuta la libreria @ai27-tech/ui por el atributo `data-theme` en <html>
  // (index.html lo fija en "dark"; no hay toggle en V1). La clase `.dark` no cambia
  // colores: solo `color-scheme`. Por eso la prueba alterna `data-theme`.
  test('el tema oscuro cambia los colores sin tocar ningun componente', async ({ page }) => {
    await login(page);
    await goTo(page, '/viajes');
    await expect(page.getByRole('table')).toBeVisible();

    const fondoDelBody = () =>
      page.locator('body').evaluate((nodo) => globalThis.getComputedStyle(nodo).backgroundColor);
    const ponerTema = (tema: 'light' | 'dark') =>
      page.evaluate((valor) => {
        globalThis.document.documentElement.dataset['theme'] = valor;
      }, tema);

    await ponerTema('light');
    const cuerpoClaro = await fondoDelBody();

    await ponerTema('dark');
    await expect.poll(fondoDelBody).not.toBe(cuerpoClaro);

    // El contenido sigue ahi: cambia el color, no la informacion.
    await expect(page.getByRole('heading', { name: 'Historial de Viajes' })).toBeVisible();
  });
});
