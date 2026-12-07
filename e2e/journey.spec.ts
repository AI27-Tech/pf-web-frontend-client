/*
 * El recorrido autenticado, contra el `bff` simulado de src/mocks/.
 *
 * Estas pruebas no cubren funcionalidad: cubren las INVARIANTES que la arquitectura
 * exige y que solo se pueden observar de punta a punta.
 */

import { expect, test } from '@playwright/test';
import { DEV_USER, login } from './support/login';

test.describe('sesion', () => {
  test('recorrido completo login → segundo factor → panel', async ({ page }) => {
    // El helper `login` llena correo, contrasena y SEGUNDO FACTOR, y envia: un solo
    // paso, un solo POST /sesion. Si el segundo factor no viajara con las credenciales,
    // el mock responderia 401 y este recorrido no llegaria al historial.
    await login(page);
    // La home redirige a `/viajes`: el Panel de Control se cerro mientras
    // `GET /api/v1/panel` no exista en el contrato (ver AppShell / panel.spec.ts).
    await expect(page).toHaveURL('/viajes');
    await expect(
      page.getByRole('heading', { name: 'Historial de Viajes', level: 1 }),
    ).toBeVisible();
  });

  test('credenciales incorrectas se reportan como credenciales, no como otra cosa', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByLabel('Correo electrónico empresarial').fill('nadie@demo.ai27');
    await page.getByLabel('Contraseña', { exact: true }).fill('incorrecta');
    await page.getByLabel('Código de verificación').fill('000000');
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();

    // El mock devuelve 401, y la app lo traduce a fallo de credenciales.
    await expect(page.getByRole('alert').first()).toContainText(/incorrectos/i);
    await expect(page).toHaveURL(/\/login/);
  });

  test('un segundo factor incorrecto da el mismo mensaje, sin revelar que el usuario existe', async ({
    page,
  }) => {
    await page.goto('/login');
    // Credenciales VÁLIDAS pero segundo factor MALO: el IdP (aquí el mock) responde el
    // mismo 401 uniforme (DEC-094). La UI no debe decir "el código es incorrecto" de
    // forma distinta a "la contraseña es incorrecta": eso filtraría que la cuenta
    // existe y que solo falló el factor.
    await page.getByLabel('Correo electrónico empresarial').fill(DEV_USER.usuario);
    await page.getByLabel('Contraseña', { exact: true }).fill(DEV_USER.password);
    await page.getByLabel('Código de verificación').fill('999999');
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();

    await expect(page.getByRole('alert').first()).toContainText(/incorrectos/i);
    await expect(page).toHaveURL(/\/login/);
  });
});

/*
 * El seguimiento vivo —las dos rutas de datos (pull + SSE), la posicion marcada por
 * degradacion y el "sin dato"— era V2 y se retiro del release path de V1 (E9-T10 /
 * F-06). Sus pruebas e2e se archivaron con el prototipo en
 * `prototipos-v2/seguimiento-vivo/`. La marca de frescura del ETA, que V1 si usa,
 * se sigue cubriendo en la prueba unitaria de FreshnessMark.
 */

// RECONECTADO (E9-T8 / E3-HU-014, AI27-27): la conversación del viaje volvió al contrato
// —ahora anclada al VIAJE (`/viajes/{id}/conversacion`), no a un `conversacion_id`—. El
// recorrido de orden por secuencia de dominio, envío idempotente y solo lectura se cubre
// en e2e/conversacion.spec.ts; el bloque de `/conversaciones/conv-1` de antes se retiró.

test.describe('viajes', () => {
  test('el detalle muestra el seguimiento curado: hito, ETA e incidencias', async ({ page }) => {
    await login(page);
    await page.goto('/viajes/viaje-2');

    // Recorte al contrato: el detalle es la vista curada `ViajeSeguimiento` (DEC-006).
    // El encabezado usa el id (ya no el folio, que no está en el contrato), y las
    // incidencias se listan por categoría curada, no por tipo interno.
    await expect(page.getByRole('heading', { name: 'Viaje viaje-2' })).toBeVisible();
    // El título de la sección de la librería no es un encabezado: la sección es una región con nombre.
    await expect(page.getByRole('region', { name: 'Incidencias' })).toBeVisible();
    await expect(page.getByText(/Incidencia de seguridad/i)).toBeVisible();
    // El ETA de viaje-2 está marcado obsoleto.
    await expect(page.getByText('Obsoleto')).toBeVisible();
  });

  test('el detalle en `loading` ocupa casi el mismo lugar que la pantalla ya cargada', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 800 });
    await login(page);
    // La lectura del viaje tarda 900 ms en el mock: la pantalla en `loading` se ve a partir de los 150 ms.
    await page.goto('/viajes/viaje-9');
    const esqueleto = page.getByRole('status', { name: 'Cargando el detalle del viaje' });
    await expect(esqueleto).toBeVisible();

    // Las tarjetas de la columna de «Seguimiento», medidas antes y después. El panel de la
    // conversación es una burbuja flotante: no ocupa lugar y no se reserva.
    const medir = (): Promise<Record<string, [number, number, number]>> =>
      page.evaluate(() => {
        const caja = (e: Element | null): [number, number, number] => {
          const b = e!.getBoundingClientRect();
          return [Math.round(b.x), Math.round(b.y), Math.round(b.width)];
        };
        const tarjetas = [...document.querySelectorAll('main [data-variant="outlined"]')];
        return {
          recorrido: caja(tarjetas[0] ?? null),
          detalles: caja(tarjetas.find((t) => /Detalles/.test(t.textContent ?? '')) ?? null),
        };
      });
    const antes = await medir();

    await expect(page.getByRole('region', { name: 'Seguimiento' })).toBeVisible();
    await expect(esqueleto).toHaveCount(0);
    // Se espera a que terminen las entradas (suben unos píxeles) antes de medir.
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
    const despues = await medir();

    // Mismo x, mismo ancho y misma posición vertical, tarjeta por tarjeta.
    const HOLGURA_TIMELINE_LOADING_PX = 16;
    for (const clave of ['recorrido', 'detalles']) {
      const [ax, ay, aw] = antes[clave]!;
      const [dx, dy, dw] = despues[clave]!;
      expect(Math.abs(ax - dx), `${clave}: x`).toBeLessThanOrEqual(1);
      expect(Math.abs(aw - dw), `${clave}: ancho`).toBeLessThanOrEqual(1);
      expect(Math.abs(ay - dy), `${clave}: y`).toBeLessThanOrEqual(
        clave === 'detalles' ? HOLGURA_TIMELINE_LOADING_PX : 1,
      );
    }
  });

  test('un viaje con emergencia y sin incidencias nunca dice «Sin incidencias reportadas»', async ({
    page,
  }) => {
    await login(page);
    // viaje-13 tiene una emergencia recién abierta. Mientras la lista de emergencias llega no se
    // sabe que existe, y antes de arreglarlo la sección afirmaba «Sin incidencias reportadas.».
    await page.goto('/viajes/viaje-13');
    const seccion = page.getByRole('region', { name: 'Incidencias' });
    await expect(seccion).toBeVisible();

    // Se observa la sección durante toda la carga: el texto falso no debe verse ni un instante.
    const vistoFalso = await page.evaluate(
      () =>
        new Promise<boolean>((resolver) => {
          const buscar = (): boolean =>
            document.body.textContent?.includes('Sin incidencias reportadas.') ?? false;
          let visto = buscar();
          const observador = new MutationObserver(() => {
            if (buscar()) visto = true;
          });
          observador.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true,
          });
          const fin = (): void => {
            if (document.body.textContent?.includes('Emergencia')) {
              observador.disconnect();
              resolver(visto);
            } else setTimeout(fin, 100);
          };
          fin();
        }),
    );
    expect(vistoFalso).toBe(false);
    await expect(seccion.getByText('Emergencia', { exact: true })).toBeVisible();
  });

  test('«Detalles» muestra origen, destino, tracto y fecha del servicio, junto al hito y al ETA', async ({
    page,
  }) => {
    await login(page);
    await page.goto('/viajes/viaje-1');
    const seguimiento = page.getByRole('region', { name: 'Seguimiento' });
    await expect(seguimiento.getByRole('heading', { name: 'Detalles' })).toBeVisible();

    // Origen, destino, tracto y fecha salen del listado: en el mock tarda unos segundos, porque
    // lo recorre página por página. Mientras tanto se ven barras, no «—».
    await expect(seguimiento.getByText('CDMX · Vallejo')).toBeVisible({ timeout: 20_000 });
    await expect(seguimiento.getByText('Monterrey · Apodaca')).toBeVisible();
    await expect(seguimiento.getByText('T-1021 · 84-AF-2K')).toBeVisible();
    await expect(seguimiento.getByText(/7 sep 2026, 2:30/)).toBeVisible();
    // Y lo del seguimiento sigue ahí.
    await expect(seguimiento.getByText('Hito actual')).toBeVisible();
    await expect(seguimiento.getByText('ETA estimado')).toBeVisible();
  });

  test('solicitar un servicio abre el formulario mínimo de alta', async ({ page }) => {
    await login(page);
    await page.goto('/viajes/new');

    /*
     * Recorte al contrato: el alta es un formulario mínimo con los campos de
     * `CrearViajeEntrada` (origen, destino, tipo de servicio, fecha). El asistente
     * rico se conservó desconectado; su recorrido vive en pruebas unitarias.
     */
    await expect(
      page.getByRole('heading', { name: 'Solicitar nuevo servicio', level: 1 }),
    ).toBeVisible();
    await expect(page.getByLabel('Origen')).toBeVisible();
    await expect(page.getByLabel('Destino final')).toBeVisible();
  });

  // DESCONECTADO (recorte al contrato): la ruta /viajes/$viajeId/bitacora se retiró
  // porque el contrato bff no define la bitácora. El componente se conserva en
  // src/_desconectado/bitacora/. Reconectar esta prueba al recrear la ruta.
  test.skip('la bitacora visible al cliente se lista', async ({ page }) => {
    await login(page);
    await page.goto('/viajes/viaje-1/bitacora');

    await expect(page.locator('ol li')).toHaveCount(3);
  });
});
