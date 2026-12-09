/*
 * Mapa de la escolta en el seguimiento del cliente (E2-HU-012 V2, DEC-159 #16.12, DEC-171),
 * contra el `bff` simulado. Los mocks cubren los cuatro `movimiento` y un caso sin él:
 *   viaje-1  En camino, dos escoltas: «En marcha» y una SIN `movimiento` (stale).
 *   viaje-10 En destino: «Estacionado desde HH:MM» y «Sin señal desde HH:MM».
 *   viaje-14 En descarga: «Detenido».
 *   viaje-9  En camino sin posiciones.
 *   viaje-12 En embarque, con posición en el mock: el portal no pinta mapa.
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { login } from './support/login';

const tarjeta = (page: Page): Locator => page.getByText('Ubicación de la escolta');
const lista = (page: Page): Locator => page.getByRole('list', { name: 'Posición de cada escolta' });

test.describe('mapa de la escolta', () => {
  test('dos escoltas: «En marcha» y «Sin actualizar» cuando no viene movimiento', async ({
    page,
  }) => {
    await login(page);
    await page.goto('/viajes/viaje-1');
    await expect(tarjeta(page)).toBeVisible();
    await expect(page.getByRole('region', { name: 'Mapa de la escolta' })).toBeVisible();
    const filas = lista(page).getByRole('listitem');
    await expect(filas).toHaveCount(2);
    await expect(filas.nth(0)).toContainText('Escolta 1');
    await expect(filas.nth(0)).toContainText('En marcha');
    await expect(filas.nth(1)).toContainText('Escolta 2');
    await expect(filas.nth(1)).toContainText(/Sin actualizar · hace \d+ min/);
    await expect(lista(page)).not.toContainText('En vivo');
    await expect(lista(page)).not.toContainText(/placa|económico|unidad_id/i);
  });

  test('escolta estacionada: «Estacionado desde HH:MM» y nunca «Sin actualizar»', async ({
    page,
  }) => {
    await login(page);
    await page.goto('/viajes/viaje-10');
    await expect(tarjeta(page)).toBeVisible();
    const filas = lista(page).getByRole('listitem');
    await expect(filas).toHaveCount(2);
    await expect(filas.nth(0)).toContainText(/Estacionado desde \d{2}:\d{2}/);
    await expect(filas.nth(0)).not.toContainText('Sin actualizar');
    await expect(filas.nth(1)).toContainText(/Sin señal desde \d{2}:\d{2}/);
    await expect(filas.nth(1)).not.toContainText('Sin actualizar');
  });

  test('escolta detenida: «Detenido»', async ({ page }) => {
    await login(page);
    await page.goto('/viajes/viaje-14');
    await expect(lista(page).getByRole('listitem')).toContainText('Detenido');
  });

  test('en camino sin posiciones: mensaje y sin mapa', async ({ page }) => {
    await login(page);
    await page.goto('/viajes/viaje-9');
    await expect(page.getByText('Ubicación no disponible por el momento')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Mapa de la escolta' })).toHaveCount(0);
  });

  test('en embarque no hay mapa aunque haya posiciones (decide el estado del viaje)', async ({
    page,
  }) => {
    await login(page);
    await page.goto('/viajes/viaje-12');
    await expect(page.getByRole('heading', { name: 'Viaje viaje-12', level: 1 })).toBeVisible();
    await expect(tarjeta(page)).toHaveCount(0);
    await expect(page.getByRole('region', { name: 'Mapa de la escolta' })).toHaveCount(0);
  });

  test('solo con teclado: el mapa y cada marca reciben foco y no atrapan el Tab', async ({
    page,
  }) => {
    await login(page);
    await page.goto('/viajes/viaje-1');
    const mapa = page.getByRole('region', { name: 'Mapa de la escolta' });
    await expect(mapa).toBeVisible();
    const marcaUno = mapa.getByRole('button', { name: /^Escolta 1 · En marcha/ });
    await marcaUno.focus();
    await expect(marcaUno).toBeFocused();
    const nombres: string[] = [];
    for (let i = 0; i < 40; i += 1) {
      await page.keyboard.press('Tab');
      nombres.push(await page.evaluate(() => document.activeElement?.getAttribute('title') ?? ''));
      if (await page.getByRole('list', { name: 'Posición de cada escolta' }).isVisible()) {
        const fueraDelMapa = await page.evaluate(
          () => !document.activeElement?.closest('[aria-label="Mapa de la escolta"]'),
        );
        if (fueraDelMapa) break;
      }
    }
    const sigueDentro = await page.evaluate(
      () => !!document.activeElement?.closest('[aria-label="Mapa de la escolta"]'),
    );
    expect(sigueDentro).toBe(false);
    expect(nombres.some((n) => n.startsWith('Escolta 2'))).toBe(true);
  });

  test('en teléfono (375 px) el mapa y la lista caben sin scroll horizontal', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await login(page);
    await page.goto('/viajes/viaje-1');
    await expect(tarjeta(page)).toBeVisible();
    const sobrante = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(sobrante).toBeLessThanOrEqual(0);
  });
});
