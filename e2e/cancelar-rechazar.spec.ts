/*
 * Cancelar / rechazar el viaje, carril cliente, contra el `bff` simulado (E1-HU-002 /
 * E9-T7, AI27-26).
 *
 * Cubre el recorrido de la DEFINICIÓN DE TERMINADO: cancelar un viaje en SOLICITADO.
 * El mock imita las tres respuestas del carril (400 sin motivo, 409 fuera de ventana,
 * 200 con el ViajeSeguimiento actualizado) y aplica la transición sobre su estado en
 * memoria, así que tras confirmar la vista refleja el nuevo estado.
 */

import { expect, test } from '@playwright/test';
import { login } from './support/login';

test.describe('cancelar · carril cliente', () => {
  test('cancela un viaje en SOLICITADO: exige motivo y refleja el nuevo estado', async ({
    page,
  }) => {
    await login(page);
    // viaje-3 arranca en SOLICITADO en el mock: dentro de la ventana de cancelación.
    await page.goto('/viajes/viaje-3');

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

    // Tras el 200, la vista refresca con el estado nuevo (sin un segundo GET): el botón de
    // cancelar deja de pintarse porque la acción ya no está permitida.
    // (El estado «Cancelado» aparece tanto en el chip del encabezado como en el hito.)
    await expect(page.getByRole('button', { name: 'Cancelar servicio' })).toBeHidden();
    await expect(page.getByText('Cancelado').first()).toBeVisible();
  });

  test('en un viaje asignado el diálogo deja elegir: rechazar el servicio manda otro estado', async ({
    page,
  }) => {
    await login(page);
    // viaje-5 está ASIGNADO: caben cancelar y rechazar.
    await page.goto('/viajes/viaje-5');
    await page.getByRole('button', { name: 'Cancelar servicio' }).click();

    await expect(page.getByRole('radio', { name: 'Cancelar el viaje' })).toBeChecked();
    // Se pulsa la opción como lo haría una persona: la librería oculta el radio nativo y pinta
    // su propia marca, que es lo que recibe el clic.
    await page.getByText('Rechazar el servicio asignado').click();
    await expect(page.getByRole('radio', { name: 'Rechazar el servicio asignado' })).toBeChecked();
    await page.getByLabel('Motivo del rechazo').fill('No acepto la unidad asignada.');
    await page.getByRole('button', { name: 'Confirmar rechazo' }).click();

    // El desenlace es el de rechazar, no el de cancelar: «Rechazado» en el chip del encabezado.
    await expect(page.getByText('Rechazado').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cancelar servicio' })).toBeHidden();
  });
});
