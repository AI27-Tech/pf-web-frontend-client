/*
 * Historial de Viajes: las tarjetas de resumen (`Stat variant="gradient"` de `@ai27-tech/ui`).
 *
 * Se ven solo en pantalla web (desde 1024 px; ver `src/features/viajes/historial/resumenVisible.ts`)
 * y su esqueleto de carga mide lo mismo que las tarjetas ya cargadas, para que la tabla no salte.
 * En tablet y teléfono no se ven.
 */
import { expect, test } from '@playwright/test';
import { login } from './support/login';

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

/** Columnas de la rejilla de la librería por ancho de ventana (contenedores de 40 rem y 64 rem). */
const COLUMNAS: ReadonlyArray<readonly [ancho: number, columnas: number]> = [[1440, 4]];

/** Por debajo de 1024 px (tablet y teléfono) las tarjetas no se ven. */
for (const ancho of [1023, 800, 375]) {
  test(`con ${ancho} px no se ven las tarjetas de resumen, solo los viajes`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 900 });
    await login(page);
    await page.goto('/viajes');
    // Desde 640 px la tabla; por debajo, las tarjetas desplegables.
    await expect(
      ancho >= 640
        ? page.getByRole('table')
        : page.getByRole('list', { name: 'Viajes de tu cuenta' }),
    ).toBeVisible();
    // Y nunca las dos a la vez.
    if (ancho >= 640) {
      await expect(page.getByRole('list', { name: 'Viajes de tu cuenta' })).toBeHidden();
    } else {
      await expect(page.getByRole('table')).toBeHidden();
    }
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
    await page.goto('/viajes');
    const resumen = page.locator('dl[aria-label="Resumen de tus viajes"]');
    await expect(resumen).toBeVisible();

    for (const etiqueta of ETIQUETAS) {
      await expect(resumen.getByText(etiqueta, { exact: true })).toBeVisible();
    }
    // La primera tarjeta lleva su descripción bajo la cifra.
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
    await page.goto('/viajes');
    // La lectura del historial tarda en el mock: el esqueleto se ve a partir de los 150 ms.
    await expect(page.getByRole('status', { name: 'Cargando historial de viajes' })).toBeVisible();

    const medir = (): Promise<number[][]> =>
      page.evaluate(() => {
        const dls = [...document.querySelectorAll('dl')].filter((d) => d.offsetParent !== null);
        return [...dls[0]!.children].map((c) => {
          const r = c.getBoundingClientRect();
          return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
        });
      });
    const esqueleto = await medir();
    expect(esqueleto).toHaveLength(4);

    await expect(page.getByRole('table')).toBeVisible();
    await esperarEntradas(page);
    const cargadas = await medir();

    // Mismo lugar y mismo tamaño, tarjeta por tarjeta (±1 px).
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
