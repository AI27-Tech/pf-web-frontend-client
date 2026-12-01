/*
 * El Historial de Viajes, contra el `bff` simulado.
 *
 */

import { expect, test, type Locator, type Page } from '@playwright/test';
import { login } from './support/login';

/**
 * El `Select` del filtro de estado es un botón que abre una lista: su nombre es el valor
 * vigente o el marcador "Todos los estados".
 */
function filtroEstado(page: Page, actual = 'Todos los estados'): Locator {
  return page.getByRole('button', { name: actual, exact: true });
}

test.describe('historial · contenido', () => {
  test('muestra el encabezado, los filtros y la tabla', async ({ page }) => {
    await login(page);
    await page.goto('/viajes');

    await expect(
      page.getByRole('heading', { name: 'Historial de Viajes', level: 1 }),
    ).toBeVisible();
    await expect(page.getByText(/Consulta los registros detallados/i)).toBeVisible();

    // La barra de filtros. Solo el filtro por estado esta cableado. El rango de fechas
    // y la busqueda de texto NO se renderizan: el contrato no los soporta.
    await expect(page.getByText('Filtros', { exact: true })).toBeVisible();
    await expect(filtroEstado(page)).toBeVisible();
    await expect(page.getByText('Rango de fechas')).toHaveCount(0);
    await expect(page.getByPlaceholder(/Buscar por ID/i)).toHaveCount(0);

    await expect(page.getByRole('table')).toBeVisible();
  });

  test('ya no ofrece el enlace "Solicitar servicio" de la pantalla anterior', async ({ page }) => {
    await login(page);
    await page.goto('/viajes');
    await expect(page.getByRole('table')).toBeVisible();

    // Se acota al contenido principal: el sidebar conserva su "Solicitar Servicio",
    // que es navegacion y no la accion que la pantalla anterior tenia en el cuerpo.
    await expect(
      page.getByRole('main').getByRole('link', { name: 'Solicitar servicio', exact: true }),
    ).toHaveCount(0);
  });

  test('pinta los chips de estado del contrato: Cerrado y Cancelado', async ({ page }) => {
    await login(page);
    await page.goto('/viajes');
    await expect(page.getByRole('table')).toBeVisible();

    // Se acota a la tabla: "Cerrado"/"Cancelado" tambien son opciones del filtro.
    const tabla = page.getByRole('table');
    await expect(tabla.getByText('Cerrado').first()).toBeVisible();
    await expect(tabla.getByText('Cancelado')).toBeVisible();
  });
});

test.describe('historial · crece hasta 10 y despues pagina', () => {
  test('con 15 viajes y 3 solicitudes muestra 10 y pasa a una segunda pagina con 8', async ({
    page,
  }) => {
    await login(page);
    await page.goto('/viajes');
    const tabla = page.getByRole('table');
    const paginacion = page.getByRole('navigation', { name: 'Pagination' });
    await expect(tabla.locator('tbody tr')).toHaveCount(10);

    // Conteo y paginas siempre visibles; hay una segunda pagina.
    await expect(paginacion).toContainText('1–10 of 18');
    await expect(paginacion.getByRole('button', { name: 'Page 1' })).toBeVisible();
    await expect(paginacion.getByRole('button', { name: 'Page 2' })).toBeVisible();

    // La tabla crece con sus filas y la paginacion queda justo debajo: no se estira al
    // alto de la pantalla dejando un hueco entre ambas.
    const cajaTabla = await tabla.boundingBox();
    const cajaPaginacion = await paginacion.boundingBox();
    expect(cajaTabla).not.toBeNull();
    expect(cajaPaginacion).not.toBeNull();
    const huecoPx = cajaPaginacion!.y - (cajaTabla!.y + cajaTabla!.height);
    expect(huecoPx).toBeGreaterThanOrEqual(0);
    expect(huecoPx).toBeLessThan(48);

    // La segunda pagina trae los 8 restantes (viaje-8 a viaje-15): las 3 solicitudes van
    // primero, y la solicitud aprobada (viaje-4) no cuenta: su viaje es la fila.
    await page.getByRole('button', { name: 'Next page' }).click();
    await expect(paginacion).toContainText('11–18 of 18');
    await expect(tabla.locator('tbody tr')).toHaveCount(8);
    await expect(page.getByRole('link', { name: 'viaje-15' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'viaje-1', exact: true })).toHaveCount(0);
  });
});

test.describe('historial · solicitudes y viajes en un solo listado', () => {
  test('las solicitudes aparecen junto a los viajes, con el chip de su estado', async ({
    page,
  }) => {
    await login(page);
    await page.goto('/viajes');
    const tabla = page.getByRole('table');
    await expect(tabla).toBeVisible();
    // Las solicitudes van primero (DEC-148 #32): SOLICITADO, COTIZADO y VENCIDA.
    await expect(tabla.getByText('solicitud-1')).toBeVisible();
    await expect(tabla.getByText('solicitud-2')).toBeVisible();
    await expect(tabla.getByText('solicitud-3')).toBeVisible();
    await expect(tabla.getByText('Cotizado')).toBeVisible();
    await expect(tabla.getByText('Vencida')).toBeVisible();
    // Y los viajes siguen ahí.
    await expect(tabla.getByText('En tránsito').first()).toBeVisible();
  });

  test('el ID de una solicitud no es enlace y pulsarla no navega a un viaje inexistente', async ({
    page,
  }) => {
    await login(page);
    await page.goto('/viajes');
    await expect(page.getByRole('table')).toBeVisible();
    await expect(page.getByRole('link', { name: 'solicitud-1' })).toHaveCount(0);
    await page.getByText('solicitud-1').click();
    await expect(page).toHaveURL(/\/viajes$/);
    // El de un viaje sí es enlace.
    await expect(page.getByRole('link', { name: 'viaje-1', exact: true })).toBeVisible();
  });

  test('una solicitud aprobada no se duplica: aparece una sola vez, como viaje', async ({
    page,
  }) => {
    await login(page);
    await page.goto('/viajes');
    await expect(page.getByRole('table')).toBeVisible();
    // viaje-4 existe como viaje y como solicitud APROBADO en el mock: una sola fila, con enlace.
    await expect(page.getByRole('link', { name: 'viaje-4', exact: true })).toHaveCount(1);
    await expect(page.getByText('viaje-4', { exact: true })).toHaveCount(1);
  });

  test('filtrar por un estado de solicitud trae solo esas solicitudes', async ({ page }) => {
    await login(page);
    await page.goto('/viajes?estado=COTIZADO');
    const tabla = page.getByRole('table');
    await expect(tabla.locator('tbody tr')).toHaveCount(1);
    await expect(tabla.getByText('solicitud-2')).toBeVisible();
    await expect(tabla.getByText('En tránsito')).toHaveCount(0);
  });
});

test.describe('historial · filtro por estado (servidor)', () => {
  test('elegir "Cerrado" filtra en el servidor y la URL lleva el estado', async ({ page }) => {
    await login(page);
    await page.goto('/viajes');
    await expect(page.getByRole('table')).toBeVisible();

    // Antes del filtro hay viajes en curso (EN_TRANSITO) en la pagina 1.
    const tabla = page.getByRole('table');
    await expect(tabla.getByText('En tránsito').first()).toBeVisible();

    // Elegir "Cerrado" navega con el search param: el filtrado es del servidor.
    await filtroEstado(page).click();
    await page.getByRole('button', { name: 'Cerrado', exact: true }).click();
    await expect(page).toHaveURL(/[?&]estado=CERRADO/);
    // El mock de bff devuelve solo los CERRADO (viaje-6, viaje-8): dos filas, todas
    // con el chip "Cerrado" y ninguna "En tránsito".
    await expect(tabla.locator('tbody tr')).toHaveCount(2);
    await expect(tabla.getByText('En tránsito')).toHaveCount(0);
    await expect(tabla.getByText('Cerrado').first()).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Pagination' })).toContainText('1–2 of 2');
  });

  test('"en curso" y "cerrado" se distinguen: EN_TRANSITO no trae los cerrados', async ({
    page,
  }) => {
    await login(page);
    await page.goto('/viajes?estado=EN_TRANSITO');
    await expect(page.getByRole('table')).toBeVisible();

    const tabla = page.getByRole('table');
    // Solo viajes en curso; ningun CERRADO ni CANCELADO.
    await expect(tabla.getByText('Cerrado')).toHaveCount(0);
    await expect(tabla.getByText('Cancelado')).toHaveCount(0);
    await expect(tabla.getByText('En tránsito').first()).toBeVisible();
  });
});

test.describe('historial · tema oscuro', () => {
  // El tema lo conmuta la libreria @ai27-tech/ui por el atributo `data-theme` en <html>
  // (index.html lo fija en "dark"; no hay toggle en V1). La clase `.dark` no cambia
  // colores: solo `color-scheme`. Por eso la prueba alterna `data-theme`.
  test('el tema oscuro cambia los colores sin tocar ningun componente', async ({ page }) => {
    await login(page);
    await page.goto('/viajes');
    await expect(page.getByRole('table')).toBeVisible();

    const fondoDelBody = () =>
      page.locator('body').evaluate((nodo) => globalThis.getComputedStyle(nodo).backgroundColor);
    const ponerTema = (tema: 'light' | 'dark') =>
      page.evaluate((valor) => {
        globalThis.document.documentElement.dataset['theme'] = valor;
      }, tema);

    await ponerTema('light');
    const cuerpoClaro = await fondoDelBody();

    await ponerTema('dark');
    await expect.poll(fondoDelBody).not.toBe(cuerpoClaro);

    // El contenido sigue ahi: cambia el color, no la informacion.
    await expect(page.getByRole('heading', { name: 'Historial de Viajes' })).toBeVisible();
  });
});
