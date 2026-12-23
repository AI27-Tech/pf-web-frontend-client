/*
 * Conversación del viaje en el panel flotante de la librería, contra el `bff` simulado.
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { goTo, login } from './support/login';

async function irAlViaje(page: Page, viajeId: string, abrir = true): Promise<Locator> {
  await goTo(page, `/viajes/${viajeId}`);
  const panel = page.getByRole('complementary', { name: 'Conversación' });
  await expect(panel).toBeVisible();
  if (abrir) {
    await panel.getByRole('button', { name: 'Expandir conversación' }).click();
    await expect(panel.getByRole('textbox', { name: 'Mensaje' })).toBeVisible();
  }
  return panel;
}

async function esperarAnimaciones(page: Page): Promise<void> {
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

test.describe('conversación · panel de mensajes flotante del detalle del viaje', () => {
  test('al abrirla se ve con el historial y el compositor', async ({ page }) => {
    await login(page);
    // viaje-1 arranca con una conversación ABIERTA, ATENDIDA y con historial.
    const panel = await irAlViaje(page, 'viaje-1');

    await expect(panel.getByRole('textbox', { name: 'Mensaje' })).toBeVisible();
    // Indicador atendido/resuelto visible (DEC-014).
    await expect(panel.getByText('Atendida')).toBeVisible();
    await expect(panel.getByRole('heading', { name: 'AI27 Operations' })).toBeVisible();
    await expect(panel.getByText('viaje-1', { exact: true })).toBeVisible();
    await expect(panel.getByText('Confirmado, la unidad sale en cuanto liberen.')).toBeVisible();
  });

  test('envía un mensaje y lo ve en la lista una sola vez', async ({ page }) => {
    await login(page);
    const panel = await irAlViaje(page, 'viaje-1');

    const texto = 'Confirmo la nueva ventana de entrega.';
    await panel.getByRole('textbox', { name: 'Mensaje' }).fill(texto);
    await panel.getByRole('button', { name: 'Enviar mensaje' }).click();

    await expect(panel.getByText(texto)).toBeVisible();
    // Tras enviarse, el campo se limpia y el texto no se duplica.
    await expect(panel.getByRole('textbox', { name: 'Mensaje' })).toHaveValue('');
    await expect(panel.getByText(texto)).toHaveCount(1);
  });

  test('carga solo la conversación del viaje que se ve', async ({ page }) => {
    const pedidas: string[] = [];
    page.on('request', (peticion) => {
      const ruta = new URL(peticion.url()).pathname;
      if (/\/conversacion(\/|$)/.test(ruta)) pedidas.push(ruta);
    });
    await login(page);
    const panel = await irAlViaje(page, 'viaje-1');
    await expect(panel.getByText('Confirmado, la unidad sale en cuanto liberen.')).toBeVisible();

    expect(pedidas.length).toBeGreaterThan(0);
    expect(pedidas.every((ruta) => ruta.includes('/viajes/viaje-1/conversacion'))).toBe(true);
  });

  test('arranca cerrada como burbuja y el encabezado de la página no trae botón de la conversación', async ({
    page,
  }) => {
    await login(page);
    const panel = await irAlViaje(page, 'viaje-1', false);

    await expect(panel.getByRole('button', { name: 'Expandir conversación' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    await expect(panel.getByRole('textbox', { name: 'Mensaje' })).toBeHidden();
    await expect(page.getByRole('button', { name: /ocultar|mostrar/i })).toHaveCount(0);
  });

  test('la burbuja no ocupa lugar: el contenido mide lo mismo con el panel cerrado y abierto', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await login(page);
    const panel = await irAlViaje(page, 'viaje-1', false);
    const seguimiento = page.getByRole('region', { name: 'Seguimiento' });
    await esperarAnimaciones(page);

    const cerrada = (await seguimiento.boundingBox())!;
    await panel.getByRole('button', { name: 'Expandir conversación' }).click();
    await expect(panel.getByRole('textbox', { name: 'Mensaje' })).toBeVisible();
    await esperarAnimaciones(page);
    const abierta = (await seguimiento.boundingBox())!;

    expect(abierta.x).toBe(cerrada.x);
    expect(abierta.width).toBe(cerrada.width);
    const incidencias = (await page.getByRole('region', { name: 'Incidencias' }).boundingBox())!;
    expect(incidencias.x).toBeGreaterThanOrEqual(cerrada.x + cerrada.width - 1);
    expect(Math.abs(incidencias.y - cerrada.y)).toBeLessThan(2);
  });

  test('en pantalla ancha la burbuja va ARRIBA a la derecha', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await login(page);
    const panel = await irAlViaje(page, 'viaje-1', false);

    const burbuja = (await panel.boundingBox())!;
    expect([burbuja.width, burbuja.height]).toEqual([48, 48]);
    expect(Math.round(burbuja.x + burbuja.width)).toBe(1440 - 16);
    expect(burbuja.y).toBe(16);

    await page.mouse.wheel(0, 2000);
    expect((await panel.boundingBox())!.y).toBe(16);
  });

  for (const ancho of [1023, 800, 375]) {
    test(`con ${ancho} px la burbuja va ABAJO a la derecha`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 800 });
      await login(page);
      const panel = await irAlViaje(page, 'viaje-1', false);

      const burbuja = (await panel.boundingBox())!;
      expect([burbuja.width, burbuja.height]).toEqual([48, 48]);
      expect(Math.round(burbuja.x + burbuja.width)).toBe(ancho - 16);
      expect(Math.round(burbuja.y + burbuja.height)).toBe(800 - 16);
    });
  }

  test('con 1024 px ya es pantalla ancha: la burbuja va arriba', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    await login(page);
    const panel = await irAlViaje(page, 'viaje-1', false);

    expect((await panel.boundingBox())!.y).toBe(16);
  });

  test('al cruzar los 1024 px con la ventana la burbuja pasa de abajo a arriba y de vuelta', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 800 });
    await login(page);
    const panel = await irAlViaje(page, 'viaje-1', false);
    await expect.poll(async () => (await panel.boundingBox())!.y).toBe(800 - 16 - 48);

    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(async () => (await panel.boundingBox())!.y).toBe(16);
    await page.setViewportSize({ width: 800, height: 800 });
    await expect.poll(async () => (await panel.boundingBox())!.y).toBe(800 - 16 - 48);
  });

  test('abierta es una hoja a la derecha, a lo alto de la pantalla, y fija al desplazar', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await login(page);
    const panel = await irAlViaje(page, 'viaje-1');
    await esperarAnimaciones(page);

    const hoja = (await panel.boundingBox())!;
    expect(hoja.y).toBe(12);
    expect(hoja.height).toBe(900 - 24);
    expect(hoja.width).toBe(352);
    expect(Math.round(hoja.x + hoja.width)).toBe(1440 - 12);

    await page.mouse.wheel(0, 2000);
    const despues = (await panel.boundingBox())!;
    expect(despues.y).toBe(12);
    expect(despues.height).toBe(900 - 24);
  });

  test('su botón la cierra de vuelta a burbuja; Escape también', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await login(page);
    const panel = await irAlViaje(page, 'viaje-1');

    await panel.getByRole('button', { name: 'Contraer conversación' }).click();
    await expect(panel.getByRole('textbox', { name: 'Mensaje' })).toBeHidden();
    await expect(panel.getByRole('button', { name: 'Expandir conversación' })).toBeFocused();
    await expect.poll(async () => (await panel.boundingBox())!.width).toBe(48);

    await panel.getByRole('button', { name: 'Expandir conversación' }).click();
    await expect(panel.getByRole('textbox', { name: 'Mensaje' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(panel.getByRole('textbox', { name: 'Mensaje' })).toBeHidden();
    await expect.poll(async () => (await panel.boundingBox())!.width).toBe(48);
  });

  test('al volver a abrirla conserva la historia ya cargada', async ({ page }) => {
    await login(page);
    const panel = await irAlViaje(page, 'viaje-1');
    await expect(panel.getByText('Confirmado, la unidad sale en cuanto liberen.')).toBeVisible();

    await panel.getByRole('button', { name: 'Contraer conversación' }).click();
    await panel.getByRole('button', { name: 'Expandir conversación' }).click();

    await expect(panel.getByText('Confirmado, la unidad sale en cuanto liberen.')).toBeVisible();
  });

  test('en teléfono la hoja ocupa el alto y casi todo el ancho, y Escape la cierra', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await login(page);
    const panel = await irAlViaje(page, 'viaje-1');
    await esperarAnimaciones(page);

    const hoja = (await panel.boundingBox())!;
    expect(hoja.y).toBe(12);
    expect(hoja.height).toBe(800 - 24);
    // 375 − 2 × 12: no pasa del ancho de la pantalla.
    expect(hoja.width).toBe(375 - 24);

    await page.keyboard.press('Escape');
    await expect(panel.getByRole('button', { name: 'Expandir conversación' })).toBeVisible();
  });

  test('la hoja no lleva velo: la página sigue a la vista y se puede pulsar', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 900 });
    await login(page);
    const panel = await irAlViaje(page, 'viaje-1');
    await expect(panel.getByRole('textbox', { name: 'Mensaje' })).toBeVisible();

    const cubierto = await page.evaluate(() =>
      [...document.querySelectorAll('body *')].some((el) => {
        const caja = el.getBoundingClientRect();
        return (
          getComputedStyle(el).position === 'fixed' &&
          caja.width >= window.innerWidth - 1 &&
          caja.height >= window.innerHeight - 1
        );
      }),
    );
    expect(cubierto).toBe(false);

    await page.getByRole('button', { name: 'Configuración' }).click();
    const dialogo = page.getByRole('dialog');
    await expect(dialogo).toBeVisible();
    await dialogo.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialogo).toHaveCount(0);
    await expect(panel.getByRole('textbox', { name: 'Mensaje' })).toBeVisible();
  });

  test('en pantalla ancha la burbuja no tapa el botón «Activar emergencia» del encabezado', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await login(page);
    const panel = await irAlViaje(page, 'viaje-1', false);
    await esperarAnimaciones(page);

    const burbuja = (await panel.boundingBox())!;
    const boton = (await page.getByRole('button', { name: 'Activar emergencia' }).boundingBox())!;
    expect(boton.y).toBeGreaterThanOrEqual(burbuja.y + burbuja.height + 8);
  });

  test('en teléfono la burbuja no tapa el final de la página', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 700 });
    await login(page);
    const panel = await irAlViaje(page, 'viaje-1', false);
    await esperarAnimaciones(page);

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const burbuja = (await panel.boundingBox())!;
    const finContenido = await page.evaluate(() => {
      const secciones = [...document.querySelectorAll('main section')];
      return Math.max(...secciones.map((e) => e.getBoundingClientRect().bottom));
    });
    expect(finContenido).toBeLessThanOrEqual(burbuja.y);
  });

  test('no tapa los botones de las otras columnas', async ({ page }) => {
    await login(page);
    await irAlViaje(page, 'viaje-1', false);
    // El botón de emergencia se puede pulsar.
    await page.getByRole('button', { name: 'Activar emergencia' }).click();
    await expect(page.getByRole('button', { name: 'Activar ahora' })).toBeVisible();
  });

  test('una conversación en solo lectura bloquea el envío y explica la razón', async ({ page }) => {
    await login(page);
    // viaje-6 arranca con una conversación en SOLO LECTURA (viaje cerrado).
    const panel = await irAlViaje(page, 'viaje-6');

    await expect(panel.getByText(/solo lectura: la ventana para escribir se cerró/i)).toBeVisible();
    await expect(panel.getByRole('textbox', { name: 'Mensaje' })).toBeDisabled();
    await expect(panel.getByRole('button', { name: 'Enviar mensaje' })).toBeDisabled();
  });

  test('un viaje sin conversación lo avisa y no deja escribir', async ({ page }) => {
    await login(page);
    const panel = await irAlViaje(page, 'viaje-3');

    await expect(panel.getByText('Este viaje todavía no tiene una conversación.')).toBeVisible();
    await expect(panel.getByRole('textbox', { name: 'Mensaje' })).toBeDisabled();
  });
});

test.describe('conversación · solo en el detalle del viaje', () => {
  test('el historial y la solicitud no tienen conversación ni muelle', async ({ page }) => {
    await login(page);
    await expect(page.getByRole('table')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Muelle de mensajería' })).toHaveCount(0);
    await expect(page.getByRole('complementary', { name: 'Conversación' })).toHaveCount(0);

    await goTo(page, '/viajes/new');
    await expect(page.getByRole('heading', { name: 'Solicitar nuevo servicio' })).toBeVisible();
    await expect(page.getByRole('complementary', { name: 'Conversación' })).toHaveCount(0);
  });

  test('no hay muelle, barra "Mensajería" ni lista de conversaciones en el detalle', async ({
    page,
  }) => {
    await login(page);
    await irAlViaje(page, 'viaje-1', false);
    await expect(page.getByRole('region', { name: 'Muelle de mensajería' })).toHaveCount(0);
    await expect(page.getByRole('region', { name: 'Lista de conversaciones' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Minimizar' })).toHaveCount(0);
  });

  test('al salir del detalle la conversación desaparece', async ({ page }) => {
    await login(page);
    await irAlViaje(page, 'viaje-1', false);

    await page.getByRole('link', { name: 'Historial de Viajes', exact: true }).first().click();
    await expect(page.getByRole('table')).toBeVisible();
    await expect(page.getByRole('complementary', { name: 'Conversación' })).toHaveCount(0);
  });

  test('el detalle no tiene un botón ni enlace "Conversación" que lleve a otra pantalla', async ({
    page,
  }) => {
    await login(page);
    await irAlViaje(page, 'viaje-1', false);
    await expect(page.getByRole('button', { name: 'Conversación', exact: true })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Conversación' })).toHaveCount(0);
  });

  test('la ruta /viajes/$viajeId/conversacion ya no existe', async ({ page }) => {
    await login(page);
    await goTo(page, '/viajes/viaje-1/conversacion');
    await expect(page.getByText('Esta página no existe')).toBeVisible();
  });
});

test.describe('conversación · palabra larga sin espacios', () => {
  /**
   * Afirma que la burbuja que contiene el texto no desborda y que queda dentro de la columna.
   */
  async function sinDesborde(panel: Locator, texto: string): Promise<void> {
    const cuerpo = panel.getByText(texto).first();
    await expect(cuerpo).toBeVisible();
    // Se mide cuando la hoja terminó de deslizarse.
    await expect
      .poll(() =>
        cuerpo
          .page()
          .evaluate(
            () =>
              document
                .getAnimations()
                .filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations === 1)
                .length,
          ),
      )
      .toBe(0);
    const medidas = await cuerpo.evaluate((el) => {
      const burbuja = el.parentElement!;
      const caja = el.closest('aside')!.getBoundingClientRect();
      return {
        scrollWidth: burbuja.scrollWidth,
        clientWidth: burbuja.clientWidth,
        derecha: burbuja.getBoundingClientRect().right,
        limitePanel: caja.right,
      };
    });
    expect(medidas.scrollWidth).toBeLessThanOrEqual(medidas.clientWidth + 1);
    expect(medidas.derecha).toBeLessThanOrEqual(medidas.limitePanel + 1);
  }

  test('la palabra larga que ya trae el mock se parte dentro de su burbuja', async ({ page }) => {
    await login(page);
    const panel = await irAlViaje(page, 'viaje-9');
    await sinDesborde(panel, 'asodhaskdgaskldhaksdhiasdh');
  });

  test('una palabra larga escrita y enviada tampoco se sale de la burbuja', async ({ page }) => {
    await login(page);
    const panel = await irAlViaje(page, 'viaje-1');
    // 300 caracteres seguidos, sin un solo espacio ni guion.
    const larga = 'x'.repeat(300);
    await panel.getByRole('textbox', { name: 'Mensaje' }).fill(larga);
    await panel.getByRole('button', { name: 'Enviar mensaje' }).click();
    await sinDesborde(panel, larga);
  });

  test('en una pantalla angosta la palabra larga tampoco desborda', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 700 });
    await login(page);
    const panel = await irAlViaje(page, 'viaje-9');
    await sinDesborde(panel, 'asodhaskdgaskldhaksdhiasdh');
  });
});
