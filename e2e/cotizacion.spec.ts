/*
 * Cotización y pago antes del viaje, desde el portal del cliente (DEC-148, E10-HU-036,
 * E1-HU-002), contra el `bff` simulado.
 *
 * Ojo: el estado del mock vive en la página. Un `page.goto` recarga la app, pierde la sesión
 * (DEC-162) y reinicia ese estado, así que el recorrido que parte de una solicitud recién
 * creada navega dentro de la app.
 */
import { expect, test, type Page } from '@playwright/test';
import { goTo, login } from './support/login';

async function solicitar(page: Page): Promise<void> {
  await goTo(page, '/viajes/new');
  await page.getByRole('textbox', { name: 'Origen' }).fill('CDMX Vallejo');
  await page.getByRole('textbox', { name: 'Destino final', exact: true }).fill('Laredo, US');
  await page.getByRole('button', { name: /Solicitar servicio/ }).click();
  await expect(page.getByRole('heading', { name: 'Solicitud enviada' })).toBeVisible();
}

test.describe('cotización · detalle de la solicitud', () => {
  test('crear, ver el detalle sin cotizar y cancelar sin pago (no cuesta)', async ({ page }) => {
    await login(page);
    await solicitar(page);
    await page.getByRole('button', { name: 'Ver mis viajes' }).click();
    await page.getByRole('link', { name: 'solicitud-nueva' }).click();

    await expect(page).toHaveURL(/\/solicitudes\/solicitud-nueva/);
    await expect(
      page.getByRole('heading', { name: 'Solicitud solicitud-nueva', level: 1 }),
    ).toBeVisible();
    await expect(page).toHaveTitle('Solicitud solicitud-nueva · AI27');
    // `cotizacion: null` es "sin cotizar" para el cliente.
    await expect(page.getByText('Sin cotizar')).toBeVisible();
    await expect(page.getByText('CDMX Vallejo')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Rechazar cotización' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Cancelar solicitud' }).click();
    const dialogo = page.getByRole('dialog');
    await expect(dialogo.getByText(/no tiene costo/)).toBeVisible();
    await expect(dialogo.getByText(/penalización/)).toHaveCount(0);
    // El motivo es opcional: se confirma sin escribirlo.
    await dialogo.getByRole('button', { name: 'Confirmar cancelación' }).click();

    await expect(dialogo).toBeHidden();
    await expect(page.getByRole('button', { name: 'Cancelar solicitud' })).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 }).getByText('Cancelado')).toBeVisible();
  });

  test('ve la cotización vigente y sus avisos', async ({ page }) => {
    await login(page);
    await goTo(page, '/solicitudes/solicitud-2');

    await expect(
      page.getByRole('heading', { name: 'Solicitud solicitud-2', level: 1 }),
    ).toBeVisible();
    await expect(page.getByText('Cotización vigente')).toBeVisible();
    await expect(page.getByText('$18,500.00 MXN')).toBeVisible();
    await expect(page.getByText('Vigente hasta')).toBeVisible();
    await expect(page.getByText('Incluye casetas y seguro de la unidad.')).toBeVisible();
    // Avisos mientras se cumplen; los de personal interno no existen para el cliente.
    await expect(page.getByText('Tienes una cotización nueva')).toBeVisible();
    await expect(page.getByText('Tu cotización está por vencer')).toBeVisible();
    // El contrato no trae operador: no se inventa uno.
    await expect(page.getByText(/operador|teléfono/i)).toHaveCount(0);
  });

  test('rechaza la cotización: es una acción distinta de cancelar y apaga los avisos', async ({
    page,
  }) => {
    await login(page);
    await goTo(page, '/solicitudes/solicitud-4');
    await expect(page.getByText('Tienes una cotización nueva')).toBeVisible();

    await page.getByRole('button', { name: 'Rechazar cotización' }).click();
    const dialogo = page.getByRole('dialog');
    await expect(dialogo.getByText(/sin costo ni penalización/)).toBeVisible();
    await dialogo.getByRole('textbox').fill('El precio no se ajusta a mi presupuesto.');
    await dialogo.getByRole('button', { name: 'Rechazar cotización' }).click();

    await expect(dialogo).toBeHidden();
    await expect(
      page.getByRole('heading', { level: 1 }).getByText('Cotización rechazada'),
    ).toBeVisible();
    await expect(page.getByText('Tienes una cotización nueva')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Rechazar cotización' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Cancelar solicitud' })).toHaveCount(0);
  });

  test('cancelar con pago hecho avisa de la penalización del 50% antes de confirmar', async ({
    page,
  }) => {
    await login(page);
    await goTo(page, '/solicitudes/solicitud-5');
    await expect(page.getByRole('button', { name: 'Rechazar cotización' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Cancelar solicitud' }).click();
    const dialogo = page.getByRole('dialog');
    await expect(dialogo.getByText(/penalización del 50%/)).toBeVisible();
    await dialogo.getByRole('button', { name: 'Confirmar cancelación' }).click();

    await expect(dialogo).toBeHidden();
    await expect(page.getByRole('heading', { level: 1 }).getByText('Cancelado')).toBeVisible();
  });

  test('una solicitud rechazada por AI27 muestra el motivo y no ofrece acciones', async ({
    page,
  }) => {
    await login(page);
    await goTo(page, '/solicitudes/solicitud-6');
    await expect(page.getByText('Se ha rechazado tu solicitud')).toBeVisible();
    await expect(page.getByText(/No contamos con cobertura en esa ruta/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cancelar solicitud' })).toHaveCount(0);
  });

  test('una solicitud que no es de la organización responde 404 y se ve como no encontrada', async ({
    page,
  }) => {
    await login(page);
    await goTo(page, '/solicitudes/solicitud-ajena');
    await expect(page.getByText('No encontramos lo que buscas')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cancelar solicitud' })).toHaveCount(0);
  });

  test('una solicitud aprobada ya es un viaje: su detalle redirige al viaje con el mismo id', async ({
    page,
  }) => {
    await login(page);
    await goTo(page, '/solicitudes/viaje-4');
    await expect(page).toHaveURL(/\/viajes\/viaje-4$/);
    await expect(page.getByRole('heading', { name: 'Viaje viaje-4', level: 1 })).toBeVisible();
  });

  test('desde el historial, la fila de una solicitud abre su detalle', async ({ page }) => {
    await login(page);
    await goTo(page, '/viajes');
    await page.getByRole('link', { name: 'solicitud-2' }).click();
    await expect(page).toHaveURL(/\/solicitudes\/solicitud-2/);
    await expect(
      page.getByRole('heading', { name: 'Solicitud solicitud-2', level: 1 }),
    ).toBeVisible();
  });
});

test.describe('cotización · conversación de la solicitud', () => {
  test('escribe a AI27 Operations en la conversación de la solicitud', async ({ page }) => {
    await login(page);
    await goTo(page, '/solicitudes/solicitud-2');
    const panel = page.getByRole('complementary', { name: 'Conversación' });
    await panel.getByRole('button', { name: 'Expandir conversación' }).click();

    await expect(panel.getByRole('heading', { name: 'AI27 Operations' })).toBeVisible();
    await expect(panel.getByText('Sí, el monto cubre ida y regreso.')).toBeVisible();

    const texto = '¿Puedo mover la fecha del servicio?';
    await panel.getByRole('textbox', { name: 'Mensaje' }).fill(texto);
    await panel.getByRole('button', { name: 'Enviar mensaje' }).click();
    await expect(panel.getByText(texto)).toHaveCount(1);
    await expect(panel.getByRole('textbox', { name: 'Mensaje' })).toHaveValue('');
  });

  test('sin conversación todavía no es un error: avisa que se está preparando', async ({
    page,
  }) => {
    await login(page);
    // `solicitud-4` no tiene conversación: `mensajeria` la crea de forma asíncrona (404 al inicio).
    await goTo(page, '/solicitudes/solicitud-4');
    const panel = page.getByRole('complementary', { name: 'Conversación' });
    await panel.getByRole('button', { name: 'Expandir conversación' }).click();
    await expect(panel.getByText(/se está preparando/)).toBeVisible();
    await expect(panel.getByText('Algo se rompió')).toHaveCount(0);
  });
});
