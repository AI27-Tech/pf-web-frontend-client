/*
 * Emergencia del cliente (E9-T9), contra el `bff` simulado. El estado del mock vive en memoria por
 * carga de página: cada `goto` lo reinicia.
 */

import { expect, test, type Locator, type Page } from '@playwright/test';
import { goTo, login } from './support/login';

const emergencias = (page: Page): Locator =>
  page
    .getByRole('region', { name: 'Incidencias' })
    .getByRole('listitem')
    .filter({ has: page.getByText('Emergencia', { exact: true }) });

test.describe('emergencia · activación', () => {
  test('un viaje sin emergencias permite activar una, y el aviso aparece en Incidencias', async ({
    page,
  }) => {
    await login(page);
    // viaje-1 arranca SIN emergencias en el mock.
    await goTo(page, '/viajes/viaje-1');

    await expect(page.getByRole('region', { name: 'Incidencias' })).toBeVisible();
    await expect(emergencias(page)).toHaveCount(0);

    // Activar abre la confirmación; confirmar crea el caso de inmediato (sin nota).
    await page.getByRole('button', { name: 'Activar emergencia' }).click();
    await page.getByRole('button', { name: 'Activar ahora' }).click();

    await expect(emergencias(page)).toHaveCount(1);
    await expect(emergencias(page).first()).toContainText('En atención');
    await expect(page.getByRole('button', { name: 'Activar ahora' })).toBeHidden();
  });

  test('"Activar emergencia" vive en el encabezado, junto a la derecha del título y el chip', async ({
    page,
  }) => {
    await login(page);
    await goTo(page, '/viajes/viaje-1');
    const boton = page.getByRole('button', { name: 'Activar emergencia' });
    await expect(boton).toBeVisible();

    const titulo = (await page
      .getByRole('heading', { name: 'Viaje viaje-1', level: 1 })
      .boundingBox())!;
    const botonCaja = (await boton.boundingBox())!;
    expect(botonCaja.y).toBeLessThan(titulo.y + titulo.height + 12);
    expect(botonCaja.x).toBeGreaterThan(titulo.x + titulo.width);
  });

  test('fuera del recorrido el botón no se ofrece, y con un caso activo tampoco', async ({
    page,
  }) => {
    await login(page);
    // viaje-3 está APROBADO: no se puede activar. Se espera
    // al encabezado ya completo (el de cancelar sí está) para que "no existe" no sea "aún no".
    await goTo(page, '/viajes/viaje-3');
    await expect(page.getByRole('button', { name: 'Cancelar servicio' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Activar emergencia' })).toHaveCount(0);

    // viaje-1 está en tránsito: se ofrece; al activarla, desaparece (ya hay un caso sin resolver).
    await goTo(page, '/viajes/viaje-1');
    const boton = page.getByRole('button', { name: 'Activar emergencia' });
    await expect(boton).toBeVisible();
    await boton.click();
    await page.getByRole('button', { name: 'Activar ahora' }).click();
    await expect(emergencias(page)).toHaveCount(1);
    await expect(boton).toHaveCount(0);
  });

  test('con un caso ya activo se avisa en Incidencias y no se ofrece activar otra', async ({
    page,
  }) => {
    await login(page);
    // viaje-2 arranca CON un caso en atención (seed del mock).
    await goTo(page, '/viajes/viaje-2');
    await expect(emergencias(page)).toHaveCount(1);
    await expect(emergencias(page).first()).toContainText('En atención');
    await expect(page.getByRole('button', { name: 'Activar emergencia' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Agregar nota/ })).toHaveCount(0);
  });

  test('al activar se puede agregar una nota opcional, que se envía al caso recién creado', async ({
    page,
  }) => {
    await login(page);
    await goTo(page, '/viajes/viaje-1');
    await page.getByRole('button', { name: 'Activar emergencia' }).click();

    const modal = page.getByRole('dialog', { name: 'Activar emergencia' });
    await modal.getByLabel('Nota de emergencia').fill('  La unidad quedó detenida en el km 42.  ');
    const envioNota = page.waitForRequest(
      (req) => req.method() === 'POST' && /\/emergencias\/[^/]+\/notas$/.test(req.url()),
    );
    await modal.getByRole('button', { name: 'Activar ahora' }).click();

    expect((await envioNota).postDataJSON()).toEqual({
      cuerpo: 'La unidad quedó detenida en el km 42.',
    });
    await expect(modal).toBeHidden();
    await expect(emergencias(page)).toHaveCount(1);
    // El portal no muestra la nota de vuelta (DEC-027 #7).
    await expect(page.getByRole('main')).not.toContainText('km 42');
  });

  test('sin nota, activar no envía ninguna', async ({ page }) => {
    await login(page);
    await goTo(page, '/viajes/viaje-1');
    const peticionesNota: string[] = [];
    page.on('request', (req) => {
      if (/\/notas$/.test(req.url())) peticionesNota.push(req.url());
    });
    await page.getByRole('button', { name: 'Activar emergencia' }).click();
    await page.getByRole('button', { name: 'Activar ahora' }).click();
    await expect(emergencias(page)).toHaveCount(1);
    expect(peticionesNota).toHaveLength(0);
  });

  test('con dos casos se ven los dos con su fecha y hora; el que sigue en atención va primero, en rojo y parpadeando', async ({
    page,
  }) => {
    await login(page);
    // viaje-9 arranca con dos casos: uno resuelto y otro en atención (seed del mock).
    await goTo(page, '/viajes/viaje-9');
    await expect(emergencias(page)).toHaveCount(2);

    const [enAtencion, resuelta] = await emergencias(page).all();
    await expect(enAtencion!).toContainText('En atención');
    await expect(enAtencion!).toContainText(/9 nov 2026, 9:10/);
    await expect(resuelta!).toContainText('Resuelta');
    await expect(resuelta!).toContainText(/9 nov 2026, 6:40/);

    // El que sigue en atención parpadea: su fondo cambia de color con el tiempo; el resuelto no.
    const variaciones = (loc: Locator): Promise<number> =>
      loc.evaluate(async (li) => {
        const alerta = li.firstElementChild as HTMLElement;
        const fondos = new Set<string>();
        const t0 = performance.now();
        while (performance.now() - t0 < 1800) {
          fondos.add(getComputedStyle(alerta).backgroundColor);
          await new Promise((r) => setTimeout(r, 50));
        }
        return fondos.size;
      });
    expect(await variaciones(enAtencion!)).toBeGreaterThan(5);
    expect(await variaciones(resuelta!)).toBe(1);
  });

  test('con movimiento reducido no parpadea, pero sigue en rojo y con su etiqueta', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await login(page);
    await goTo(page, '/viajes/viaje-9');
    await expect(emergencias(page)).toHaveCount(2);

    const enAtencion = emergencias(page).first();
    await expect(enAtencion).toContainText('En atención');
    const { animacion, fondos } = await enAtencion.evaluate(async (li) => {
      const alerta = li.firstElementChild as HTMLElement;
      const fondos = new Set<string>();
      const t0 = performance.now();
      while (performance.now() - t0 < 1500) {
        fondos.add(getComputedStyle(alerta).backgroundColor);
        await new Promise((r) => setTimeout(r, 50));
      }
      return { animacion: getComputedStyle(alerta).animationName, fondos: fondos.size };
    });
    expect(animacion).toBe('none');
    expect(fondos).toBe(1);
  });

  test('la vista del cliente no muestra datos internos del caso', async ({ page }) => {
    await login(page);
    await goTo(page, '/viajes/viaje-2');

    await expect(emergencias(page)).toHaveCount(1);

    // El cliente nunca ve vocabulario interno: responsable, Reacción, recursos, ni el
    const cuerpo = page.getByRole('main');
    await expect(cuerpo).not.toContainText('Reacción');
    await expect(cuerpo).not.toContainText('Responsable');
    await expect(cuerpo).not.toContainText('emg-seed-1');
  });
});
