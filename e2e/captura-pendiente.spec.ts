/*
 * Captura sin enviar: confirmar al salir de la pantalla y avisar en el login si la sesión
 * se corta con datos capturados. El corte se simula con el header x-mock-session-cut: el
 * siguiente poll del detalle responde 401 y el refresh también.
 */
import { expect, test } from '@playwright/test';
import { login } from './support/login';

test.describe('captura sin enviar: confirmar al salir', () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
    await page.getByRole('link', { name: 'Solicitar Servicio', exact: true }).click();
    await page.getByRole('textbox', { name: 'Origen' }).fill('CDMX Vallejo');
  });

  test('al salir con datos pide confirmar y «Seguir aquí» conserva lo escrito', async ({
    page,
  }) => {
    await page.getByRole('link', { name: 'Historial de Viajes', exact: true }).click();
    await expect(page.getByRole('heading', { name: '¿Salir sin enviar?' })).toBeVisible();
    await page.getByRole('button', { name: 'Seguir aquí' }).click();
    await expect(page).toHaveURL(/\/viajes\/new/);
    await expect(page.getByRole('textbox', { name: 'Origen' })).toHaveValue('CDMX Vallejo');
  });

  test('«Salir y descartar» continúa a la otra pantalla', async ({ page }) => {
    await page.getByRole('link', { name: 'Historial de Viajes', exact: true }).click();
    await page.getByRole('button', { name: 'Salir y descartar' }).click();
    await expect(
      page.getByRole('heading', { name: 'Historial de Viajes', level: 1 }),
    ).toBeVisible();
  });
});

test('si la sesión se corta con datos sin enviar, el login lo dice', async ({ page }) => {
  test.setTimeout(60_000);
  await login(page);
  await page.goto('/viajes/viaje-3');
  await page.getByRole('button', { name: 'Cancelar servicio' }).click();
  await page.getByLabel('Motivo de la cancelación').fill('Ya no lo necesito.');
  // El siguiente poll del detalle recibe 401 y el refresh también: la sesión se corta.
  await page.setExtraHTTPHeaders({ 'x-mock-session-cut': '1' });
  await expect(page).toHaveURL(/\/login\?.*capturaPerdida=true/, { timeout: 30_000 });
  await expect(
    page.getByText(
      'Tu sesión finalizó. La información capturada no se envió. Inicia sesión de nuevo para continuar.',
    ),
  ).toBeVisible();
  // El corte no pasa por el modal de salida.
  await expect(page.getByRole('heading', { name: '¿Salir sin enviar?' })).toHaveCount(0);
});
