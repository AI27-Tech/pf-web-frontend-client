/*
 * Cancelar el viaje, carril cliente, contra el `bff` simulado (E1-HU-002 / E9-T7,
 * AI27-26).
 *
 * Desde tracer.45 el cliente solo cancela: ya no puede rechazar el servicio asignado
 * (DEC-148 #14). Cubre el recorrido de la DEFINICIÓN DE TERMINADO: cancelar un viaje
 * APROBADO. El mock imita las tres respuestas del carril (400 sin motivo, 409 fuera de
 * ventana, 200 con el ViajeSeguimiento actualizado) y aplica la transición sobre su estado
 * en memoria, así que tras confirmar la vista refleja el nuevo estado.
 */
import { expect, test } from '@playwright/test';
import { login } from './support/login';
test.describe('cancelar · carril cliente', () => {
  test('cancela un viaje en APROBADO: exige motivo y refleja el nuevo estado', async ({ page }) => {
    await login(page);
    // viaje-3 arranca en APROBADO en el mock: dentro de la ventana de cancelación.
    await page.goto('/viajes/viaje-3');
    const seccion = page.getByRole('heading', { name: 'Cancelación' });
    await expect(seccion).toBeVisible();
    // Se ofrece cancelar; rechazar el servicio ya no existe (DEC-148 #14).
    await expect(page.getByRole('button', { name: 'Cancelar viaje' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Rechazar servicio' })).toHaveCount(0);
    // Abrir el diálogo: el confirmar está inerte sin motivo (regla DEC-111).
    await page.getByRole('button', { name: 'Cancelar viaje' }).click();
    const confirmar = page.getByRole('button', { name: 'Confirmar cancelación' });
    await expect(confirmar).toBeDisabled();
    // Con motivo, se habilita y se confirma.
    await page.getByLabel('Motivo de la cancelación').fill('Cambié de planes, ya no lo necesito.');
    await expect(confirmar).toBeEnabled();
    await confirmar.click();
    // Tras el 200, la vista refresca con el estado nuevo (sin un segundo GET): la tarjeta
    // de cancelar deja de pintarse porque la acción ya no está permitida.
    // (El estado «Cancelado» aparece tanto en el chip del encabezado como en el hito.)
    await expect(page.getByRole('heading', { name: 'Cancelación' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Cancelar viaje' })).toBeHidden();
    await expect(page.getByText('Cancelado').first()).toBeVisible();
  });
});
