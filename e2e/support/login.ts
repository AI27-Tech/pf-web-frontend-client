import type { Page } from '@playwright/test';

/** Credenciales del `bff` simulado. Ver src/mocks/data.ts. */
export const DEV_USER = {
  usuario: 'cliente@demo.ai27',
  password: 'demo1234',
  // Segundo factor (TOTP).
  segundoFactor: '123456',
} as const;

export async function login(page: Page): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Correo electrónico empresarial').fill(DEV_USER.usuario);
  await page.getByLabel('Contraseña', { exact: true }).fill(DEV_USER.password);
  await page.getByLabel('Código de verificación').fill(DEV_USER.segundoFactor);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  // Tras autenticarse, la home redirige al Historial de Viajes (el Panel de Control se
  // cerro mientras `GET /api/v1/panel` no exista en el contrato; ver AppShell).
  await page.getByRole('heading', { name: 'Historial de Viajes', level: 1 }).waitFor();
}

/*
 * Navega dentro de la app sin recargar la página.
 *
 * La sesión vive solo en memoria (DEC-162): un `page.goto` es una carga completa y la
 * pierde, y también reinicia el estado del `bff` simulado. Después de `login(page)` se
 * navega con esta función. Usa el historial del navegador, que el router escucha.
 */
export async function goTo(page: Page, ruta: string): Promise<void> {
  await page.evaluate((destino) => {
    window.history.pushState({}, '', destino);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, ruta);
}
