import { expect, test } from './fixtures';
import { gotoApp, openSettings, showMachine, showRegisters } from './helpers';

test('aplica y persiste tema, fuente y +N ciclos', async ({ page }) => {
  await gotoApp(page);
  await openSettings(page);

  await page
    .locator('.settings-field')
    .filter({ hasText: 'Ciclos por' })
    .locator('input')
    .fill('9');
  await page
    .locator('.settings-field')
    .filter({ hasText: 'Tema' })
    .locator('select')
    .selectOption('dark');
  await page
    .locator('.settings-field')
    .filter({ hasText: 'Fuente del editor' })
    .locator('input')
    .fill('17');

  await page.getByRole('button', { name: 'Aplicar', exact: true }).click();
  await expect(page.locator('.settings-dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: '+9 Ciclos', exact: true })).toBeVisible();

  const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
  const fontSize = () =>
    page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--editor-font-size').trim(),
    );

  await expect.poll(theme).toBe('dark');
  await expect.poll(fontSize).toBe('17px');

  await page.reload();
  await expect(page.locator('.status-pill')).toHaveText('Listo', { timeout: 20_000 });
  await expect(page.getByRole('button', { name: '+9 Ciclos', exact: true })).toBeVisible();
  await expect.poll(theme).toBe('dark');
  await expect.poll(fontSize).toBe('17px');
});

test('rechaza una configuración inválida sin cerrar el diálogo', async ({ page }) => {
  await gotoApp(page);
  await openSettings(page);

  await page
    .locator('.settings-field')
    .filter({ hasText: 'Latencia ADD' })
    .locator('input')
    .fill('1');
  await page.getByRole('button', { name: 'Aplicar', exact: true }).click();

  await expect(page.locator('.settings-error')).toContainText('addLatency');
  await expect(page.locator('.settings-dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar ajustes' }).click();
});

test('muestra los registros como números y lo persiste', async ({ page }, testInfo) => {
  await gotoApp(page);
  await openSettings(page);

  await page
    .locator('.settings-toggle')
    .filter({ hasText: 'Registros como números' })
    .locator('input')
    .check();
  await page.getByRole('button', { name: 'Aplicar', exact: true }).click();
  await expect(page.locator('.settings-dialog')).toHaveCount(0);

  await showMachine(page, testInfo);
  await showRegisters(page, testInfo);
  await expect(page.locator('.reg-name').first()).toHaveText('R0');
  await expect(page.locator('.reg-name').nth(1)).toHaveText('R1');

  await page.reload();
  await expect(page.locator('.status-pill')).toHaveText('Listo', { timeout: 20_000 });
  await showMachine(page, testInfo);
  await showRegisters(page, testInfo);
  await expect(page.locator('.reg-name').first()).toHaveText('R0');
});

test('el modo de saltos usa un selector de tres estados', async ({ page }) => {
  await gotoApp(page);
  await openSettings(page);

  const branchMode = page
    .locator('.settings-field')
    .filter({ hasText: 'Modo de saltos' })
    .locator('select');

  await branchMode.selectOption('btb');
  await expect(branchMode).toHaveValue('btb');

  await branchMode.selectOption('delay-slot');
  await expect(branchMode).toHaveValue('delay-slot');

  await branchMode.selectOption('off');
  await expect(branchMode).toHaveValue('off');
});
