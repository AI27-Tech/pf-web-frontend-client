/*
 * Emergencia del cliente, contra el `bff` simulado (E9-T9, AI27-28).
 *
 * Cubre el recorrido de la DEFINICIÓN DE TERMINADO del ticket que sigue vigente:
 *   - activar una emergencia (crea y envía de inmediato, sin exigir nota previa);
 *   - que el aviso de emergencia activa aparezca en la sección «Incidencias»;
 *   - que la vista del cliente no exponga datos internos (notas, responsable, Reacción).
 *
 * Cada caso de emergencia se ve en «Incidencias» con su estado y su fecha y hora (el que sigue en
 * atención, en rojo y parpadeando). La pantalla ya no ofrece notas de emergencia: se comprueba
 * que no estén.
 *
 * El mock imita la proyección por audiencia del `bff`: el cliente solo ve el indicador agregado.
 * El estado del mock vive en memoria por carga de página, así que cada test estrena su propio
 * estado (un `goto` recarga la app).
 */

import { expect, test, type Locator, type Page } from '@playwright/test';
import { login } from './support/login';

/** Entradas de emergencia de la sección: las que titulan «Emergencia». */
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
    await page.goto('/viajes/viaje-1');

    await expect(page.getByRole('region', { name: 'Incidencias' })).toBeVisible();
    await expect(emergencias(page)).toHaveCount(0);

    // Activar abre la confirmación; confirmar crea el caso de inmediato (sin nota).
    await page.getByRole('button', { name: 'Activar emergencia' }).click();
    await page.getByRole('button', { name: 'Activar ahora' }).click();

    // El caso aparece dentro de Incidencias, en atención y con su fecha y hora.
    await expect(emergencias(page)).toHaveCount(1);
    await expect(emergencias(page).first()).toContainText('En atención');
    await expect(page.getByRole('button', { name: 'Activar ahora' })).toBeHidden();
  });

  test('"Activar emergencia" vive en el encabezado, junto a la derecha del título y el chip', async ({
    page,
  }) => {
    await login(page);
    await page.goto('/viajes/viaje-1');
    const boton = page.getByRole('button', { name: 'Activar emergencia' });
    await expect(boton).toBeVisible();

    const titulo = (await page
      .getByRole('heading', { name: 'Viaje viaje-1', level: 1 })
      .boundingBox())!;
    const botonCaja = (await boton.boundingBox())!;
    // Arriba a la derecha: en la franja del título y a su derecha.
    expect(botonCaja.y).toBeLessThan(titulo.y + titulo.height + 12);
    expect(botonCaja.x).toBeGreaterThan(titulo.x + titulo.width);
  });

  test('fuera del recorrido el botón no se ofrece, y con un caso activo tampoco', async ({
    page,
  }) => {
    await login(page);
    // viaje-3 está SOLICITADO: no se puede activar, así que el botón no se pinta. Se espera
    // al encabezado ya completo (el de cancelar sí está) para que "no existe" no sea "aún no".
    await page.goto('/viajes/viaje-3');
    await expect(page.getByRole('button', { name: 'Cancelar servicio' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Activar emergencia' })).toHaveCount(0);

    // viaje-1 está en tránsito: se ofrece; al activarla, desaparece (ya hay un caso sin resolver).
    await page.goto('/viajes/viaje-1');
    const boton = page.getByRole('button', { name: 'Activar emergencia' });
    await expect(boton).toBeVisible();
    await boton.click();
    await page.getByRole('button', { name: 'Activar ahora' }).click();
    await expect(emergencias(page)).toHaveCount(1);
    await expect(boton).toHaveCount(0);
  });

  test('con un caso ya activo se avisa en Incidencias y no se ofrecen notas ni lista de casos', async ({
    page,
  }) => {
    await login(page);
    // viaje-2 arranca CON un caso en atención (seed del mock).
    await page.goto('/viajes/viaje-2');

    await expect(emergencias(page)).toHaveCount(1);
    await expect(emergencias(page).first()).toContainText('En atención');
    // Con un caso sin resolver no se ofrece otra emergencia.
    await expect(page.getByRole('button', { name: 'Activar emergencia' })).toHaveCount(0);

    // No hay notas de emergencia ni registro de casos.
    await expect(page.getByLabel('Nota de emergencia')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Agregar nota' })).toHaveCount(0);
    await expect(page.getByRole('region', { name: 'Casos' })).toHaveCount(0);
  });

  test('con dos casos se ven los dos con su fecha y hora; el que sigue en atención va primero, en rojo y parpadeando', async ({
    page,
  }) => {
    await login(page);
    // viaje-9 arranca con dos casos: uno resuelto y otro en atención (seed del mock).
    await page.goto('/viajes/viaje-9');
    await expect(emergencias(page)).toHaveCount(2);

    const [enAtencion, resuelta] = await emergencias(page).all();
    // Orden: lo que sigue en atención arriba, lo resuelto después. Cada uno con día y hora.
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
    await page.goto('/viajes/viaje-9');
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
    await page.goto('/viajes/viaje-2');

    await expect(emergencias(page)).toHaveCount(1);

    // El cliente nunca ve vocabulario interno: responsable, Reacción, recursos, ni el
    // id técnico del caso.
    const cuerpo = page.getByRole('main');
    await expect(cuerpo).not.toContainText('Reacción');
    await expect(cuerpo).not.toContainText('Responsable');
    await expect(cuerpo).not.toContainText('emg-seed-1');
  });
});
