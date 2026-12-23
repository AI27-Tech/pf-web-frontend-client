/*
 * Alta de solicitud (E1-HU-001). Los campos se localizan por rol y no con `getByLabel`: el
 * asterisco de requerido de `FormField` forma parte del texto del label.
 */

import { expect, test, type Page } from '@playwright/test';
import { goTo, login } from './support/login';

/**
 * Elige una opción de un select por su etiqueta ("Tipo de escolta", "Tipo de sobreescolta").
 * El `Select` de la librería es un botón nombrado por su `<label>`.
 */
async function elegirTipoEscolta(
  page: Page,
  etiqueta: 'Tipo de escolta' | 'Tipo de sobreescolta',
  opcion: 'Patrulla',
): Promise<void> {
  await page.getByRole('button', { name: etiqueta }).click();
  await page.getByRole('option', { name: opcion, exact: true }).click();
}

/** Completa la fecha y la hora, opcionales (DEC-148 #38). Origen y destino los llena cada prueba. */
async function completarFechaHora(page: Page): Promise<void> {
  await page.getByLabel('Fecha del servicio').fill('20/11/2026');
  await page.getByLabel('Fecha del servicio').press('Tab');
  await page.getByRole('textbox', { name: 'Horas' }).click();
  await page.keyboard.type('0930');
  await page.keyboard.press('a');
}

test.describe('solicitud · formulario mínimo', () => {
  test('el enlace del sidebar lleva al formulario', async ({ page }) => {
    await login(page);

    await page.getByRole('link', { name: 'Solicitar Servicio', exact: true }).click();

    await expect(page).toHaveURL(/\/viajes\/new/);
    await expect(
      page.getByRole('heading', { name: 'Solicitar nuevo servicio', level: 1 }),
    ).toBeVisible();
  });

  test('el envío está deshabilitado mientras falte origen o destino', async ({ page }) => {
    await login(page);
    await goTo(page, '/viajes/new');

    const enviar = page.getByRole('button', { name: /Solicitar servicio/ });
    await expect(enviar).toBeDisabled();

    // Solo origen: sigue deshabilitado.
    await page.getByRole('textbox', { name: 'Origen' }).fill('CDMX Vallejo');
    await expect(enviar).toBeDisabled();

    // Origen + destino bastan: escolta, fecha y hora son opcionales.
    const destino = page.getByRole('textbox', { name: 'Destino final', exact: true });
    await destino.fill('Laredo, US');
    await expect(enviar).toBeEnabled();
    // Fecha sin hora lo bloquea; completar la hora lo libera.
    await page.getByLabel('Fecha del servicio').fill('20/11/2026');
    await page.getByLabel('Fecha del servicio').press('Tab');
    await expect(enviar).toBeDisabled();
    await page.getByRole('textbox', { name: 'Horas' }).click();
    await page.keyboard.type('0930');
    await page.keyboard.press('a');
    await expect(enviar).toBeEnabled();

    // Borrar el destino lo vuelve a deshabilitar.
    await destino.fill('');
    await expect(enviar).toBeDisabled();
  });

  test('agrega y quita paradas; solo las paradas se numeran', async ({ page }) => {
    await login(page);
    await goTo(page, '/viajes/new');

    await page.getByText('Seguimiento con múltiples destinos').click();
    await expect(page.getByRole('textbox', { name: 'Destino 1', exact: true })).toBeVisible();
    // El destino final no se numera.
    await expect(page.getByRole('textbox', { name: 'Destino final', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Agregar otro destino' }).click();
    await expect(page.getByRole('textbox', { name: 'Destino 2', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Agregar otro destino' }).click();
    await expect(page.getByRole('textbox', { name: 'Destino 3', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Quitar Destino 2' }).click();
    await expect(page.getByRole('textbox', { name: 'Destino 3', exact: true })).toBeHidden();
    await expect(page.getByRole('textbox', { name: 'Destino 2', exact: true })).toBeVisible();
  });

  test('arrastrar un destino cambia el orden y el destino final sigue al último', async ({
    page,
  }) => {
    await login(page);
    await goTo(page, '/viajes/new');

    await page.getByRole('textbox', { name: 'Origen' }).fill('CDMX Vallejo');
    await page.getByRole('textbox', { name: 'Destino final', exact: true }).fill('Laredo, US');
    await page.getByText('Seguimiento con múltiples destinos').click();
    await page.getByRole('textbox', { name: 'Destino 1', exact: true }).fill('Monterrey');
    await page.getByRole('button', { name: 'Agregar otro destino' }).click();
    await page.getByRole('textbox', { name: 'Destino 2', exact: true }).fill('Saltillo');

    // Arrastre real con el puntero: el asa del Destino 2 se lleva por encima del Destino 1.
    const asa = await page.getByRole('button', { name: 'Reordenar Destino 2' }).boundingBox();
    const objetivo = await page
      .getByRole('textbox', { name: 'Destino 1', exact: true })
      .boundingBox();
    expect(asa).not.toBeNull();
    expect(objetivo).not.toBeNull();
    await page.mouse.move(asa!.x + asa!.width / 2, asa!.y + asa!.height / 2);
    await page.mouse.down();
    // Varios pasos: el componente sigue al puntero y calcula la posición con cada movimiento.
    await page.mouse.move(asa!.x + asa!.width / 2, objetivo!.y + 4, { steps: 12 });
    await page.mouse.up();

    await expect(page.getByRole('textbox', { name: 'Destino 1', exact: true })).toHaveValue(
      'Saltillo',
    );
    await expect(page.getByRole('textbox', { name: 'Destino 2', exact: true })).toHaveValue(
      'Monterrey',
    );
    // El destino final sigue siendo el último punto de la ruta.
    await expect(page.getByRole('textbox', { name: 'Destino final', exact: true })).toHaveValue(
      'Laredo, US',
    );
  });

  test('el teclado reordena: espacio toma, ↓ mueve y espacio suelta', async ({ page }) => {
    await login(page);
    await goTo(page, '/viajes/new');

    await page.getByText('Seguimiento con múltiples destinos').click();
    await page.getByRole('textbox', { name: 'Destino 1', exact: true }).fill('Monterrey');
    await page.getByRole('button', { name: 'Agregar otro destino' }).click();
    await page.getByRole('textbox', { name: 'Destino 2', exact: true }).fill('Saltillo');

    await page.getByRole('button', { name: 'Reordenar Destino 1' }).focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Space');

    await expect(page.getByRole('textbox', { name: 'Destino 1', exact: true })).toHaveValue(
      'Saltillo',
    );
    await expect(page.getByRole('button', { name: 'Reordenar Destino 2' })).toBeFocused();
  });

  test('elige tipo de escolta y sobreescolta, y la vista previa los muestra', async ({ page }) => {
    await login(page);
    await goTo(page, '/viajes/new');
    await elegirTipoEscolta(page, 'Tipo de escolta', 'Patrulla');
    await page.getByText('Agregar sobreescolta').click();
    await elegirTipoEscolta(page, 'Tipo de sobreescolta', 'Patrulla');
    const vista = page.getByRole('complementary', { name: 'Vista previa de la solicitud' });
    await expect(vista.getByText('Patrulla')).toHaveCount(2);
  });

  test('moto no se ofrece ni en escolta ni en sobreescolta (DEC-167 #10)', async ({ page }) => {
    await login(page);
    await goTo(page, '/viajes/new');
    await page.getByRole('button', { name: 'Tipo de escolta' }).click();
    await expect(page.getByRole('option', { name: 'Patrulla', exact: true })).toBeVisible();
    await expect(page.getByRole('option', { name: 'Moto', exact: true })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await page.getByText('Agregar sobreescolta').click();
    await page.getByRole('button', { name: 'Tipo de sobreescolta' }).click();
    await expect(page.getByRole('option', { name: 'Moto', exact: true })).toHaveCount(0);
  });

  test('el botón de envío está bajo la vista previa', async ({ page }) => {
    await login(page);
    await goTo(page, '/viajes/new');
    // El botón es posterior a la vista previa y no forma parte del formulario.
    const vista = page.getByRole('complementary', { name: 'Vista previa de la solicitud' });
    const enviar = page.getByRole('button', { name: /Solicitar servicio/ });
    const cajaVista = await vista.boundingBox();
    const cajaBoton = await enviar.boundingBox();
    expect(cajaVista).not.toBeNull();
    expect(cajaBoton).not.toBeNull();
    expect(cajaBoton!.y).toBeGreaterThanOrEqual(cajaVista!.y + cajaVista!.height);
  });

  test('Enter en un campo también envía', async ({ page }) => {
    await login(page);
    await goTo(page, '/viajes/new');
    await page.getByRole('textbox', { name: 'Origen' }).fill('CDMX Vallejo');
    await page.getByRole('textbox', { name: 'Destino final', exact: true }).fill('Laredo, US');
    await completarFechaHora(page);
    await page.getByRole('textbox', { name: 'Destino final', exact: true }).press('Enter');
    await expect(page.getByRole('heading', { name: 'Solicitud enviada' })).toBeVisible();
  });

  test('la fecha se ve como AAAA Mmm DD y la hora en 12 horas', async ({ page }) => {
    await login(page);
    await goTo(page, '/viajes/new');
    await completarFechaHora(page);
    await page.getByLabel('Fecha del servicio').focus();
    await page.getByLabel('Fecha del servicio').blur();
    await expect(page.getByLabel('Fecha del servicio')).toHaveValue('2026 Nov 20');
    await expect(page.getByRole('textbox', { name: 'AM/PM' })).toHaveValue('AM');
  });

  test('crea una solicitud con origen, varias paradas y tipo de servicio hasta Solicitado', async ({
    page,
  }) => {
    await login(page);
    await goTo(page, '/viajes/new');

    await page.getByRole('textbox', { name: 'Origen' }).fill('CDMX Vallejo');
    await page.getByRole('textbox', { name: 'Destino final', exact: true }).fill('Laredo, US');
    await page.getByText('Seguimiento con múltiples destinos').click();
    await page.getByRole('textbox', { name: 'Destino 1', exact: true }).fill('Monterrey');
    await page.getByRole('button', { name: 'Agregar otro destino' }).click();
    await page.getByRole('textbox', { name: 'Destino 2', exact: true }).fill('Nuevo Laredo');
    // Tipo de servicio: solo hay dos opciones fijas, Local y Foráneo.
    await page.getByRole('button', { name: 'Tipo de servicio' }).click();
    await expect(page.getByRole('option', { name: 'Local', exact: true })).toBeVisible();
    await page.getByRole('option', { name: 'Foráneo', exact: true }).click();
    await completarFechaHora(page);

    await page.getByRole('button', { name: /Solicitar servicio/ }).click();

    // El mock devuelve la forma de contrato Solicitud con el id de la solicitud creada,
    // en estado SOLICITADO (el estado inicial lo fija el servidor, no el cliente).
    await expect(page.getByRole('heading', { name: 'Solicitud enviada' })).toBeVisible();
    await expect(page.getByText('solicitud-nueva')).toBeVisible();
    await expect(page.getByText(/estado Solicitado/i)).toBeVisible();

    // "Ver mis viajes" lleva al historial, donde la solicitud nueva ya se ve, en Solicitado.
    await page.getByRole('button', { name: 'Ver mis viajes' }).click();
    await expect(page).toHaveURL(/\/viajes$/);
    const fila = page.getByRole('row').filter({ hasText: 'solicitud-nueva' });
    await expect(fila).toBeVisible();
    await expect(fila.getByText('Solicitado')).toBeVisible();
  });
});
