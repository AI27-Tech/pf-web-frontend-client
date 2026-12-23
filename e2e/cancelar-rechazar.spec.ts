/*
 * Cancelar el viaje desde el detalle (E1-HU-002 / E9-T7), contra el `bff` simulado.
 */

import { expect, test } from '@playwright/test';
import { goTo, login } from './support/login';

test.describe('cancelar · carril cliente', () => {
  test('cancela un viaje APROBADO: exige motivo y refleja el nuevo estado', async ({ page }) => {
    await login(page);
    await goTo(page, '/viajes/viaje-3');

    await expect(page.getByRole('button', { name: 'Cancelar servicio' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Rechazar servicio' })).toHaveCount(0);

    // Abrir el diálogo: el confirmar está inerte sin motivo (regla DEC-111).
    await page.getByRole('button', { name: 'Cancelar servicio' }).click();
    await expect(page.getByRole('radio')).toHaveCount(0);
    const confirmar = page.getByRole('button', { name: 'Confirmar cancelación' });
    await expect(confirmar).toBeDisabled();

    // Con motivo, se habilita y se confirma.
    await page.getByLabel('Motivo de la cancelación').fill('Cambié de planes, ya no lo necesito.');
    await expect(confirmar).toBeEnabled();
    await confirmar.click();

    // (El estado «Cancelado» aparece tanto en el chip del encabezado como en el hito.)
    await expect(page.getByRole('button', { name: 'Cancelar servicio' })).toBeHidden();
    await expect(page.getByText('Cancelado').first()).toBeVisible();
  });

  test('en un viaje asignado solo se ofrece cancelar: ya no hay rechazo del servicio (DEC-148 #14)', async ({
    page,
  }) => {
    await login(page);
    await goTo(page, '/viajes/viaje-5');
    await page.getByRole('button', { name: 'Cancelar servicio' }).click();
    await expect(page.getByLabel('Motivo de la cancelación')).toBeVisible();
    await expect(page.getByRole('radio')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Confirmar rechazo' })).toHaveCount(0);
  });
});
