/*
 * El Historial de Viajes, contra el `bff` simulado.
 *
 */

import { expect, test, type Locator, type Page } from '@playwright/test';
import { login } from './support/login';

/** Pestaña por estado: su nombre es la etiqueta y el conteo, p. ej. "Entregado 2". */
function pestana(page: Page, nombre: string | RegExp): Locator {
  return page.getByRole('tab', { name: nombre });
}

test.describe('historial · contenido', () => {
  test('muestra el encabezado, las pestañas por estado y la tabla', async ({ page }) => {
    await login(page);
    await page.goto('/viajes');

    await expect(
      page.getByRole('heading', { name: 'Historial de Viajes', level: 1 }),
    ).toBeVisible();
    await expect(page.getByText(/Consulta los registros detallados/i)).toBeVisible();

    // Las pestañas: "Todos" y los cuatro pasos del timeline del detalle, con su conteo
    // (15 viajes en el mock). El rango de fechas NO se renderiza: el contrato no lo soporta.
    // La busqueda por ID se filtra en el cliente, a la derecha de las pestañas.
    await expect(page.getByRole('tab')).toHaveText([
      'Todos 15',
      'Solicitado 2',
      'Confirmado 2',
      'En tránsito 7',
      'Entregado 2',
    ]);
    await expect(pestana(page, 'Todos 15')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('Rango de fechas')).toHaveCount(0);
    await expect(page.getByRole('searchbox', { name: 'Buscar viaje por ID' })).toBeVisible();

    await expect(page.getByRole('table')).toBeVisible();
  });

  test('ya no ofrece el enlace "Solicitar servicio" de la pantalla anterior', async ({ page }) => {
    await login(page);
    await page.goto('/viajes');
    await expect(page.getByRole('table')).toBeVisible();

    // Se acota al contenido principal: el sidebar conserva su "Solicitar Servicio",
    // que es navegacion y no la accion que la pantalla anterior tenia en el cuerpo.
    await expect(
      page.getByRole('main').getByRole('link', { name: 'Solicitar servicio', exact: true }),
    ).toHaveCount(0);
  });

  test('pinta los chips de estado del contrato: Cerrado y Cancelado', async ({ page }) => {
    await login(page);
    await page.goto('/viajes');
    await expect(page.getByRole('table')).toBeVisible();

    // Se acota a la tabla para no confundir el chip con una pestaña.
    const tabla = page.getByRole('table');
    await expect(tabla.getByText('Cerrado').first()).toBeVisible();
    await expect(tabla.getByText('Cancelado')).toBeVisible();
  });
});

test.describe('historial · crece hasta 10 y despues pagina', () => {
  test('con los 15 viajes del mock muestra 10 y pasa a una segunda pagina con 5', async ({
    page,
  }) => {
    await login(page);
    await page.goto('/viajes');
    const tabla = page.getByRole('table');
    const paginacion = page.getByRole('navigation', { name: 'Pagination' });
    await expect(tabla.locator('tbody tr')).toHaveCount(10);

    // Conteo y paginas siempre visibles; hay una segunda pagina.
    await expect(paginacion).toContainText('1–10 of 15');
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

    // La segunda pagina trae los 5 restantes (viaje-11 a viaje-15).
    await page.getByRole('button', { name: 'Next page' }).click();
    await expect(paginacion).toContainText('11–15 of 15');
    await expect(tabla.locator('tbody tr')).toHaveCount(5);
    await expect(page.getByRole('link', { name: 'viaje-15' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'viaje-1', exact: true })).toHaveCount(0);
  });
});

test.describe('historial · pestañas por estado', () => {
  test('elegir "Entregado" filtra la lista y la URL lleva la pestaña', async ({ page }) => {
    await login(page);
    await page.goto('/viajes');
    await expect(page.getByRole('table')).toBeVisible();

    // Antes del filtro hay viajes en curso (EN_TRANSITO) en la pagina 1.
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
    await page.goto('/viajes?estado=en-transito');
    await expect(page.getByRole('table')).toBeVisible();

    const tabla = page.getByRole('table');
    await expect(tabla.locator('tbody tr')).toHaveCount(7);
    // Ni cerrados ni cancelados; si los estados en marcha (embarque, destino, descarga...).
    await expect(tabla.getByText('Cerrado')).toHaveCount(0);
    await expect(tabla.getByText('Cancelado')).toHaveCount(0);
    await expect(tabla.getByText('En descarga')).toBeVisible();
  });

  test('volver a "Todos" quita el filtro y regresa a la primera pagina', async ({ page }) => {
    await login(page);
    await page.goto('/viajes?estado=entregado');
    await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(2);

    await pestana(page, /^Todos/).click();
    await expect(page).not.toHaveURL(/estado=/);
    await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(10);
  });

  test('un enlace viejo con un estado del contrato se ignora y muestra "Todos"', async ({
    page,
  }) => {
    await login(page);
    await page.goto('/viajes?estado=CERRADO');
    await expect(page.getByRole('table')).toBeVisible();

    await expect(pestana(page, /^Todos/)).toHaveAttribute('aria-selected', 'true');
  });

  test('el detalle conserva la pestaña: "Historial de Viajes" regresa a ella', async ({ page }) => {
    await login(page);
    await page.goto('/viajes?estado=entregado');
    await page.getByRole('link', { name: 'viaje-6' }).click();
    await page
      .getByRole('navigation', { name: 'Ruta de navegación' })
      .getByRole('link', { name: 'Historial de Viajes' })
      .click();

    await expect(page).toHaveURL(/[?&]estado=entregado/);
    await expect(pestana(page, /^Entregado/)).toHaveAttribute('aria-selected', 'true');
  });
});

test.describe('historial · tema oscuro', () => {
  // El tema lo conmuta la libreria @ai27-tech/ui por el atributo `data-theme` en <html>
  // (index.html lo fija en "dark"; no hay toggle en V1). La clase `.dark` no cambia
  // colores: solo `color-scheme`. Por eso la prueba alterna `data-theme`.
  test('el tema oscuro cambia los colores sin tocar ningun componente', async ({ page }) => {
    await login(page);
    await page.goto('/viajes');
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
