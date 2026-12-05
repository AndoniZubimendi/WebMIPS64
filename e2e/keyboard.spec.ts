import { expect, test } from './fixtures';
import { gotoApp, openSettings } from './helpers';

test('funcionan los atajos F7/F8/F4', async ({ page }) => {
  await gotoApp(page);
  const cycles = page.locator('.statusline span').nth(1);
  const stepButton = page.getByRole('button', { name: 'Ciclo', exact: true });

  await page.keyboard.press('F7');
  await expect(cycles).not.toHaveText('0 ciclos');
  await expect(stepButton).toBeEnabled();

  await page.keyboard.press('Shift+F7');
  await expect(page.locator('.status-pill')).toContainText('Ciclo');
  await expect(stepButton).toBeEnabled();
  await page.keyboard.press('Shift+F8');
  await expect(page.locator('.status-pill')).toContainText('Ciclo');
  await expect(stepButton).toBeEnabled();

  await page.keyboard.press('F8');
  await expect(cycles).not.toHaveText('1 ciclos');
  await expect(stepButton).toBeEnabled();

  await page.keyboard.press('F4');
  await expect(page.locator('.status-pill')).toHaveText('Finalizado', {
    timeout: 20_000,
  });
});

test('Escape cierra Ajustes y restaura el foco', async ({ page }) => {
  await gotoApp(page);
  const trigger = page.getByRole('button', { name: 'Ajustes', exact: true });
  await trigger.click();
  await expect(page.locator('.settings-dialog')).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(page.locator('.settings-dialog')).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test('el foco queda atrapado dentro de Ajustes', async ({ page }) => {
  await gotoApp(page);
  await openSettings(page);

  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('Tab');
    const inside = await page.evaluate(() =>
      Boolean(document.querySelector('.settings-dialog')?.contains(document.activeElement)),
    );
    expect(inside).toBe(true);
  }
});
