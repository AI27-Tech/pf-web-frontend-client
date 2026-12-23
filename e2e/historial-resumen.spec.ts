/*
 * Tarjetas de resumen del Historial.
 */
import { expect, test } from '@playwright/test';
import { goTo, login } from './support/login';

/** Espera a que terminen las entradas: mientras suben, las tarjetas se miden a medio camino. */
async function esperarEntradas(page: import('@playwright/test').Page): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations === 1)
            .length,
      ),
    )
    .toBe(0);
}

const ETIQUETAS = [
  'Monitoreos activos',
  'Viajes totales',
  'Cotizaciones por revisar',
  'Incidencias actuales',
];

const COLUMNAS: ReadonlyArray<readonly [ancho: number, columnas: number]> = [[1440, 4]];

for (const ancho of [1023, 800, 375]) {
  test(`con ${ancho} px no se ven las tarjetas de resumen, solo los viajes`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 900 });
    await login(page);
    await goTo(page, '/viajes');
    await expect(page.getByRole('table')).toBeVisible();
    await expect(page.locator('dl[aria-label="Resumen de tus viajes"]')).toBeHidden();
    await expect(page.getByText('Monitoreos activos', { exact: true })).toBeHidden();
  });
}

for (const [ancho, columnas] of COLUMNAS) {
  test(`con ${ancho} px se ven las cuatro tarjetas de resumen en ${columnas} columna(s)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: ancho, height: 900 });
    await login(page);
    await goTo(page, '/viajes');
    const resumen = page.locator('dl[aria-label="Resumen de tus viajes"]');
    await expect(resumen).toBeVisible();

    for (const etiqueta of ETIQUETAS) {
      await expect(resumen.getByText(etiqueta, { exact: true })).toBeVisible();
    }
    await expect(resumen.getByText('Viajes en curso')).toBeVisible();

    await expect(page.getByRole('table')).toBeVisible();
    await esperarEntradas(page);
    const xs = await resumen.evaluate((dl) => [
      ...new Set([...dl.children].map((c) => Math.round(c.getBoundingClientRect().x))),
    ]);
    expect(xs).toHaveLength(columnas);
  });
}

for (const ancho of [1440, 1024]) {
  test(`con ${ancho} px el esqueleto mide lo mismo que las tarjetas ya cargadas`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: ancho, height: 900 });
    await login(page);
    await goTo(page, '/viajes');
    // La lectura del historial tarda en el mock: el esqueleto se ve a partir de los 150 ms.
    await expect(page.getByRole('status', { name: 'Cargando historial de viajes' })).toBeVisible();

    const medir = (): Promise<number[][]> =>
      page.evaluate(() => {
        const dls = [...document.querySelectorAll('dl')].filter((d) => d.offsetParent !== null);
        // Medidas de diseño: no las mueve la animación de entrada (`transform`).
        return [...dls[0]!.children].map((c) => {
          const e = c as HTMLElement;
          return [e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight];
        });
      });
    const esqueleto = await medir();
    expect(esqueleto).toHaveLength(4);

    await expect(page.getByRole('table')).toBeVisible();
    await esperarEntradas(page);
    const cargadas = await medir();

    cargadas.forEach((caja, i) => {
      caja.forEach((valor, j) => {
        expect(
          Math.abs(valor - esqueleto[i]![j]!),
          `tarjeta ${i}, medida ${j}`,
        ).toBeLessThanOrEqual(1);
      });
    });
  });
}
