import { expect, test } from './fixtures';

test('funciona offline y expone un manifest instalable', async ({ page, context }) => {
  await page.goto('/WebMIPS64/');
  await expect(page.locator('.status-pill')).toHaveText('Listo', { timeout: 20_000 });

  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect(page.locator('.pwa-toast')).toContainText('offline', { timeout: 10_000 });
  await page.reload();
  await expect(page.locator('.status-pill')).toHaveText('Listo', { timeout: 20_000 });
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
    .toBe(true);

  const manifest = await page.evaluate(async () => {
    const response = await fetch('manifest.webmanifest');
    return (await response.json()) as {
      name?: string;
      icons?: Array<{ sizes?: string; purpose?: string }>;
    };
  });
  expect(manifest.name).toBe('WebMIPS64');
  expect(manifest.icons?.some((icon) => icon.sizes === '192x192')).toBe(true);
  expect(manifest.icons?.some((icon) => icon.sizes === '512x512')).toBe(true);
  expect(manifest.icons?.some((icon) => icon.purpose === 'maskable')).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.status-pill')).toHaveText('Listo', { timeout: 20_000 });
  await expect(page.getByRole('button', { name: 'Ejecutar', exact: true })).toBeEnabled();

  await page.getByLabel('Cargar ejemplo').selectOption('hola');
  await expect(page.locator('.statusline')).toContainText('Ejemplo: hola.s', {
    timeout: 20_000,
  });

  await context.setOffline(false);
});
