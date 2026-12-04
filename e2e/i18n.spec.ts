import { expect, test } from './fixtures';
import { gotoApp, openSettings } from './helpers';

test('cambia a inglés, persiste y vuelve a español', async ({ page }, testInfo) => {
  await gotoApp(page);
  await openSettings(page);

  await page.getByRole('combobox', { name: 'Idioma' }).selectOption('en');
  await page.getByRole('button', { name: 'Aplicar', exact: true }).click();
  await expect(page.locator('.settings-dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Step', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Run', exact: true })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  await page.reload();
  await expect(page.locator('.status-pill')).toHaveText('Ready', { timeout: 20_000 });
  await expect(page.getByRole('button', { name: 'Step', exact: true })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  await expect(page.getByRole('button', { name: 'Assemble', exact: true })).toBeVisible();
  if (testInfo.project.name === 'mobile') {
    await expect(page.getByRole('button', { name: 'Machine', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Settings', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Machine', exact: true }).click();
  } else {
    await expect(page.getByRole('button', { name: 'Code', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Events', exact: true })).toBeVisible();
  }
  await expect(page.getByRole('tab', { name: 'Cycles', exact: true })).toBeVisible();

  if (testInfo.project.name === 'mobile') {
    await page.getByRole('button', { name: 'Terminal', exact: true }).click();
  }
  await expect(page.getByRole('button', { name: 'Clear text', exact: true })).toBeVisible();

  if (testInfo.project.name === 'mobile') {
    await page.getByRole('button', { name: 'Editor', exact: true }).click();
  }
  await page.getByRole('button', { name: 'Show QR code to share' }).click();
  const qrDialog = page.getByRole('dialog', { name: 'Share via QR' });
  await expect(qrDialog).toBeVisible();
  await expect(qrDialog.locator('.qr-image')).toBeVisible();
  await page.getByRole('button', { name: 'Close', exact: true }).click();

  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Language' }).selectOption('es');
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(page.locator('.settings-dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Paso', exact: true })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
});
