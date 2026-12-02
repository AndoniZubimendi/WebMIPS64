import { expect, test } from './fixtures';
import { gotoApp } from './helpers';

test('en landscape la vista de máquina conserva altura útil', async ({ page }) => {
  await gotoApp(page);
  await page.getByRole('button', { name: 'Máquina', exact: true }).click();
  await expect(page.locator('.machine-panel')).toBeVisible();

  await page.getByRole('button', { name: 'Ejecutar', exact: true }).click();
  await expect(page.locator('.status-pill')).toHaveText('Finalizado', {
    timeout: 20_000,
  });

  const cycles = page.locator('.cycles-view');
  await expect(cycles).toBeVisible();
  const cyclesBox = await cycles.boundingBox();
  if (!cyclesBox) throw new Error('No se ve la grilla de ciclos');
  expect(cyclesBox.height).toBeGreaterThan(50);

  const bottomNav = await page.locator('.bottom-nav').boundingBox();
  expect(bottomNav?.height ?? 0).toBeLessThan(45);

  const hasOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth > window.innerWidth ||
      document.documentElement.scrollHeight > window.innerHeight,
  );
  expect(hasOverflow).toBe(false);
});
