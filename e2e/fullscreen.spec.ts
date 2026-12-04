import { expect, test } from './fixtures';
import { gotoApp } from './helpers';

test('el control de pantalla completa alterna el modo inmersivo', async ({ page }) => {
  await gotoApp(page);

  const enter = page.getByRole('button', { name: 'Pantalla completa', exact: true });
  await expect(enter).toBeVisible();
  await expect(enter).toHaveAttribute('aria-pressed', 'false');

  await enter.click();
  await expect.poll(() => page.evaluate(() => document.fullscreenElement !== null)).toBe(true);
  const exit = page.getByRole('button', { name: 'Salir de pantalla completa', exact: true });
  await expect(exit).toHaveAttribute('aria-pressed', 'true');

  await exit.click();
  await expect.poll(() => page.evaluate(() => document.fullscreenElement !== null)).toBe(false);
  await expect(enter).toHaveAttribute('aria-pressed', 'false');
});
