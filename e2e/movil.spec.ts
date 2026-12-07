/*
 * Versión móvil: la barra lateral es un cajón, las tarjetas de
 * resumen del Historial no se ven y ninguna pantalla se sale de lado.
 */
import { expect, test } from '@playwright/test';
import { login } from './support/login';

const TELEFONO = { width: 375, height: 812 };

const barra = (page: import('@playwright/test').Page) =>
  page.getByRole('navigation', { name: 'Principal' });

test.describe('móvil · barra lateral', () => {
  test.use({ viewport: TELEFONO });

  test('no reserva ninguna columna: el contenido usa todo el ancho y hay un botón de menú', async ({
    page,
  }) => {
    await login(page);
    await page.goto('/viajes/new');
    await expect(page.locator('form.solicitud-form')).toBeVisible();

    await expect(barra(page)).toBeHidden();
    const menu = page.getByRole('button', { name: 'Abrir menú de navegación' });
    await expect(menu).toBeVisible();
    const caja = (await menu.boundingBox())!;
    expect([caja.width, caja.height]).toEqual([44, 44]);
    expect(caja.x).toBeLessThanOrEqual(16);

    const ancho = await page.evaluate(
      () => document.querySelector('main')!.getBoundingClientRect().width,
    );
    expect(ancho).toBe(TELEFONO.width);
  });

  test('el botón abre un cajón encima del contenido, con velo, y Escape lo cierra devolviendo el foco', async ({
    page,
  }) => {
    await login(page);
    // El detalle del viaje: tiene bloques con animación de entrada, que se pintarían por encima de un
    // cajón que quedara en una capa más baja.
    await page.goto('/viajes/viaje-1');
    await expect(page.getByRole('region', { name: 'Seguimiento' })).toBeVisible();

    const menu = page.getByRole('button', { name: 'Abrir menú de navegación' });
    await menu.click();
    await expect(barra(page)).toBeVisible();
    // Se espera a que termine de deslizarse desde la izquierda.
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
    const caja = (await barra(page).boundingBox())!;
    // 240 px de ancho (15 rem), pegado a la izquierda y a todo el alto de la pantalla.
    expect([caja.x, caja.y, caja.width, caja.height]).toEqual([0, 0, 240, TELEFONO.height]);
    await expect(page.locator('[data-sidebar-backdrop]')).toBeVisible();
    // El contenido no se movió: el cajón va encima.
    const ancho = await page.evaluate(
      () => document.querySelector('main')!.getBoundingClientRect().width,
    );
    expect(ancho).toBe(TELEFONO.width);
    // Con el cajón abierto no queda detrás del contenido animado.
    await expect(barra(page).getByRole('link', { name: 'Solicitar Servicio' })).toBeInViewport({
      ratio: 1,
    });
    const alFrente = await page.evaluate(() => {
      const fila = [...document.querySelectorAll('nav[aria-label="Principal"] a')].find((a) =>
        a.textContent?.includes('Solicitar'),
      )!;
      const r = fila.getBoundingClientRect();
      // Varios puntos a lo ancho de la fila: un bloque del contenido solo la tapa en una parte.
      return [0.1, 0.35, 0.6, 0.85, 0.97].every((f) =>
        fila.contains(document.elementFromPoint(r.x + r.width * f, r.y + r.height / 2)),
      );
    });
    expect(alFrente).toBe(true);

    await page.keyboard.press('Escape');
    await expect(barra(page)).toBeHidden();
    await expect(menu).toBeFocused();
  });

  test('un clic en el velo cierra el cajón y elegir una fila navega y lo cierra', async ({
    page,
  }) => {
    await login(page);
    await page.goto('/viajes/new');
    await expect(page.locator('form.solicitud-form')).toBeVisible();

    await page.getByRole('button', { name: 'Abrir menú de navegación' }).click();
    await expect(barra(page)).toBeVisible();
    // El velo cubre la pantalla; se pulsa fuera del cajón (que llega hasta x = 240).
    await page.mouse.click(330, 400);
    await expect(barra(page)).toBeHidden();

    await page.getByRole('button', { name: 'Abrir menú de navegación' }).click();
    await barra(page).getByRole('link', { name: 'Historial de Viajes' }).click();
    await expect(page).toHaveURL(/\/viajes$/);
    await expect(barra(page)).toBeHidden();
  });
});

test.describe('móvil · pantallas', () => {
  test.use({ viewport: TELEFONO });

  for (const [nombre, ruta, listo] of [
    ['el Historial', '/viajes', 'table'],
    ['Solicitar nuevo servicio', '/viajes/new', 'form'],
    ['el detalle del viaje', '/viajes/viaje-2', 'detalle'],
  ] as const) {
    test(`${nombre} no se sale de lado`, async ({ page }) => {
      await login(page);
      await page.goto(ruta);
      if (listo === 'table')
        await expect(page.getByRole('list', { name: 'Viajes de tu cuenta' })).toBeVisible();
      else if (listo === 'form') await expect(page.locator('form.solicitud-form')).toBeVisible();
      else await expect(page.getByRole('region', { name: 'Seguimiento' })).toBeVisible();

      const medidas = await page.evaluate(() => ({
        documento: document.documentElement.scrollWidth,
        ventana: document.documentElement.clientWidth,
      }));
      expect(medidas.documento).toBeLessThanOrEqual(medidas.ventana);
    });
  }

  test('Solicitar nuevo servicio tampoco se sale de lado con 320 px, el teléfono más angosto', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await login(page);
    await page.goto('/viajes/new');
    await expect(page.locator('form.solicitud-form')).toBeVisible();

    const medidas = await page.evaluate(() => ({
      documento: document.documentElement.scrollWidth,
      ventana: document.documentElement.clientWidth,
    }));
    expect(medidas.documento).toBeLessThanOrEqual(medidas.ventana);
  });

  test('el detalle queda alineado con su título: 16 px de margen, sin sangrado doble', async ({
    page,
  }) => {
    await login(page);
    await page.goto('/viajes/viaje-2');
    const seguimiento = page.getByRole('region', { name: 'Seguimiento' });
    await expect(seguimiento).toBeVisible();

    // Se espera a que terminen las entradas: mientras suben, la tarjeta se mide a medio camino.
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

    const titulo = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
    const tarjeta = (await seguimiento.locator('[data-variant="outlined"]').first().boundingBox())!;
    expect(tarjeta.x).toBe(titulo.x);
    expect(tarjeta.x + tarjeta.width).toBe(TELEFONO.width - 16);
  });

  test('en el detalle, «Incidencias» va antes que «Seguimiento»', async ({ page }) => {
    await login(page);
    await page.goto('/viajes/viaje-2');
    const incidencias = page.getByRole('region', { name: 'Incidencias' });
    const seguimiento = page.getByRole('region', { name: 'Seguimiento' });
    await expect(seguimiento).toBeVisible();
    await expect(incidencias).toBeVisible();
    await expect
      .poll(async () => (await incidencias.boundingBox())!.y)
      .toBeLessThan((await seguimiento.boundingBox())!.y);
  });

  test('en el detalle, el botón de acción ocupa todo el ancho disponible', async ({ page }) => {
    await login(page);
    // viaje-5 (asignado): solo «Cancelar servicio».
    await page.goto('/viajes/viaje-5');
    const boton = page.getByRole('button', { name: 'Cancelar servicio' });
    await expect(boton).toBeVisible();
    const titulo = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
    await expect
      .poll(async () => (await boton.boundingBox())!.width)
      .toBe(TELEFONO.width - 2 * titulo.x);
  });

  test('el Historial muestra las pestañas y los viajes como tarjetas, sin tabla', async ({
    page,
  }) => {
    await login(page);
    await page.goto('/viajes');
    await expect(page.getByRole('list', { name: 'Viajes de tu cuenta' })).toBeVisible();
    await expect(page.getByRole('tablist')).toBeVisible();
    await expect(page.getByRole('table')).toBeHidden();
  });
  test('cada viaje del Historial se despliega con sus datos y el enlace al detalle', async ({
    page,
  }) => {
    await login(page);
    await page.goto('/viajes');
    const lista = page.getByRole('list', { name: 'Viajes de tu cuenta' });
    const primero = lista.getByRole('listitem').first();
    const boton = primero.getByRole('button', { expanded: false });
    await expect(boton).toBeVisible();
    // Cerrado solo se ve el ID y el estado; los datos y el enlace no.
    await expect(primero.getByText('Origen', { exact: true })).toBeHidden();
    await expect(primero.getByRole('link', { name: 'Ver detalle' })).toBeHidden();
    await boton.click();
    await expect(primero.getByRole('button', { expanded: true })).toBeVisible();
    for (const dato of ['Origen', 'Destino', 'Tracto', 'Fecha del servicio', 'Incidencias']) {
      await expect(primero.getByText(dato, { exact: true })).toBeVisible();
    }
    await primero.getByRole('link', { name: 'Ver detalle' }).click();
    await expect(page).toHaveURL(/\/viajes\/viaje-/);
  });
  test('desplegar un viaje no deja la página más ancha que la pantalla', async ({ page }) => {
    await login(page);
    await page.goto('/viajes');
    const primero = page
      .getByRole('list', { name: 'Viajes de tu cuenta' })
      .getByRole('listitem')
      .first();
    await primero.getByRole('button').click();
    await expect(primero.getByText('Origen', { exact: true })).toBeVisible();
    const medidas = await page.evaluate(() => ({
      documento: document.documentElement.scrollWidth,
      ventana: document.documentElement.clientWidth,
    }));
    expect(medidas.documento).toBeLessThanOrEqual(medidas.ventana);
  });
});

test.describe('móvil · desde 640 px', () => {
  test('con 640 px vuelve la columna de iconos de la librería (64 px) con su botón de contraer', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 800 });
    await login(page);
    await page.goto('/viajes');
    await expect(page.getByRole('table')).toBeVisible();

    await expect(barra(page)).toBeVisible();
    expect((await barra(page).boundingBox())!.width).toBe(64);
    // Un solo botón para expandir (el de la propia barra) y sin botón de menú.
    await expect(page.getByRole('button', { name: 'Expandir barra lateral' })).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Abrir menú de navegación' })).toBeHidden();
  });

  test('al cruzar los 640 px con la ventana la barra pasa de cajón a columna y de vuelta', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 800 });
    await login(page);
    await page.goto('/viajes/new');
    await expect(page.locator('form.solicitud-form')).toBeVisible();
    await expect(barra(page)).toBeVisible();

    await page.setViewportSize({ width: 600, height: 800 });
    await expect(barra(page)).toBeHidden();
    await page.setViewportSize({ width: 800, height: 800 });
    await expect(barra(page)).toBeVisible();
  });
});

test.describe('barra lateral en escritorio (la de la librería, como el panel interno)', () => {
  test('lleva el logo y el botón de contraer ARRIBA, y contraída solo deja el botón', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await login(page);
    await page.goto('/viajes');
    await expect(page.getByRole('table')).toBeVisible();

    const nav = barra(page);
    // Columna de borde a borde de 240 px (15 rem), sin margen ni tarjeta.
    expect([...Object.values((await nav.boundingBox())!)]).toEqual([0, 0, 240, 900]);
    const logo = nav.getByRole('img', { name: 'AI27' });
    await expect(logo).toBeVisible();
    const boton = nav.getByRole('button', { name: 'Contraer barra lateral' });
    await expect(boton).toHaveAttribute('aria-expanded', 'true');
    // Arriba: en la franja del encabezado, a la derecha del logo.
    const cajaBoton = (await boton.boundingBox())!;
    const cajaLogo = (await logo.boundingBox())!;
    expect(cajaBoton.y + cajaBoton.height).toBeLessThanOrEqual(56);
    expect(cajaBoton.x).toBeGreaterThan(cajaLogo.x + cajaLogo.width);

    await boton.click();
    await expect.poll(async () => (await nav.boundingBox())!.width).toBe(64);
    await expect(logo).toBeHidden();
    const expandir = nav.getByRole('button', { name: 'Expandir barra lateral' });
    await expect(expandir).toHaveAttribute('aria-expanded', 'false');
    expect((await expandir.boundingBox())!.y).toBeLessThan(56);

    await expandir.click();
    await expect.poll(async () => (await nav.boundingBox())!.width).toBe(240);
    await expect(logo).toBeVisible();
  });

  test('en el detalle de escritorio «Incidencias» sigue a la derecha de «Seguimiento»', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await login(page);
    await page.goto('/viajes/viaje-2');
    const incidencias = page.getByRole('region', { name: 'Incidencias' });
    const seguimiento = page.getByRole('region', { name: 'Seguimiento' });
    await expect(seguimiento).toBeVisible();
    await expect
      .poll(async () => (await incidencias.boundingBox())!.x)
      .toBeGreaterThan((await seguimiento.boundingBox())!.x);
  });

  test('agrupa las filas en las secciones «Operación» y «Cuenta», y contraída oculta sus títulos', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await login(page);
    await page.goto('/viajes');
    await expect(page.getByRole('table')).toBeVisible();

    const nav = barra(page);
    const operacion = nav.getByText('Operación', { exact: true });
    const cuenta = nav.getByText('Cuenta', { exact: true });
    await expect(operacion).toBeVisible();
    await expect(cuenta).toBeVisible();

    const historial = nav.getByRole('link', { name: 'Historial de Viajes' });
    const solicitar = nav.getByRole('link', { name: 'Solicitar Servicio' });
    const configuracion = nav.getByRole('button', { name: 'Configuración' });
    const y = async (l: typeof historial) => (await l.boundingBox())!.y;
    // Orden vertical: Operación, sus dos filas, Cuenta y Configuración debajo.
    expect(await y(operacion)).toBeLessThan(await y(historial));
    expect(await y(solicitar)).toBeLessThan(await y(cuenta));
    expect(await y(cuenta)).toBeLessThan(await y(configuracion));

    await nav.getByRole('button', { name: 'Contraer barra lateral' }).click();
    await expect.poll(async () => (await nav.boundingBox())!.width).toBe(64);
    await expect(operacion).toBeHidden();
    await expect(cuenta).toBeHidden();
    // Las filas siguen ahí como iconos.
    await expect(historial).toBeVisible();
    await expect(configuracion).toBeVisible();
  });
});
