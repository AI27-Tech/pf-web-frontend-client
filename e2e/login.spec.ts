/*
 * Smoke tests. El harness, no la cobertura.
 *
 * Corren contra el bundle de produccion (`vite preview`) y sin backend: por eso solo
 * comprueban lo que no depende de la API — que la app arranca, que el login renderiza
 * y que la guarda de rutas privadas redirige.
 *
 * TODO: cuando exista un backend alcanzable o un mock, anadir el flujo de escritura
 * (solicitud de servicio) y el de degradacion (matar el stream y verificar que la app
 * pasa a polling y AVISA).
 */

import { expect, test } from '@playwright/test';

test('la pagina de login renderiza, con el campo de segundo factor', async ({ page }) => {
  await page.goto('/login');

  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  await expect(page.getByLabel('Correo electrónico empresarial')).toBeVisible();
  await expect(page.getByLabel('Contraseña', { exact: true })).toBeVisible();
  // El segundo factor es un paso único dentro del login, no una ruta aparte.
  await expect(page.getByLabel('Código de verificación')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible();
});

test('enviar el login vacío muestra los dos errores y enfoca el correo', async ({ page }) => {
  await page.goto('/login');

  await page.getByRole('button', { name: 'Iniciar sesión' }).click();

  await expect(page.getByText('Escribe tu correo')).toBeVisible();
  await expect(page.getByText('Escribe tu contraseña')).toBeVisible();
  await expect(page.getByLabel('Correo electrónico empresarial')).toBeFocused();
});

test('una ruta privada redirige a login sin sesion', async ({ page }) => {
  await page.goto('/viajes');

  // La guarda corre en beforeLoad, antes de que el loader dispare su peticion.
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible();
});

test('la raiz redirige a login sin sesion', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login/);
});
