import { expect, test } from './fixtures';
import { gotoApp, openSettings } from './helpers';

function forwardingButton(page: import('@playwright/test').Page) {
  return page.locator('.optimization-controls').getByRole('button', { name: /Forwarding/ });
}

function branchModeSelect(page: import('@playwright/test').Page) {
  return page.getByRole('combobox', { name: 'Modo de saltos' });
}

test('configura forwarding y saltos desde la barra principal y persiste', async ({
  page,
}, testInfo) => {
  await gotoApp(page);

  await expect(page.locator('.metadata-chip')).toHaveCount(0);
  await expect(forwardingButton(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(branchModeSelect(page)).toHaveValue('off');
  await expect(branchModeSelect(page).locator('option[value="delay-slot"]')).toHaveText(
    testInfo.project.name === 'mobile' ? 'Delay' : 'Delay Slot',
  );

  await forwardingButton(page).click();
  await expect(forwardingButton(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.status-pill')).toHaveText('Configuración aplicada');

  await openSettings(page);
  const settings = page.locator('.settings-dialog');
  await expect(settings.getByRole('checkbox', { name: 'Forwarding' })).toHaveCount(0);
  await expect(settings.getByRole('combobox', { name: 'Modo de saltos' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Cerrar ajustes' }).click();

  await branchModeSelect(page).selectOption('btb');
  await expect(branchModeSelect(page)).toHaveValue('btb');
  await expect(page.locator('.status-pill')).toHaveText('Configuración aplicada');

  await branchModeSelect(page).selectOption('delay-slot');
  await expect(branchModeSelect(page)).toHaveValue('delay-slot');
  await expect(page.locator('.status-pill')).toHaveText('Configuración aplicada');

  await page.reload();
  await expect(page.locator('.status-pill')).toHaveText('Listo', { timeout: 20_000 });
  await expect(forwardingButton(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(branchModeSelect(page)).toHaveValue('delay-slot');
});

test('pide confirmación si ya hay ciclos ejecutados y siempre reinicia', async ({ page }) => {
  await gotoApp(page);
  const cycles = page.locator('.statusline span').nth(1);

  await page.getByRole('button', { name: 'Ciclo', exact: true }).click();
  await expect(cycles).not.toHaveText('0 ciclos');
  const afterStep = await cycles.textContent();

  await forwardingButton(page).click();
  const dialog = page.getByRole('alertdialog', { name: 'Reiniciar simulación' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(forwardingButton(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(cycles).toHaveText(afterStep ?? '');

  await branchModeSelect(page).selectOption('btb');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Reiniciar y aplicar', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(branchModeSelect(page)).toHaveValue('btb');
  await expect(cycles).toHaveText('0 ciclos');
  await expect(page.locator('.status-pill')).toHaveText('Configuración aplicada');
});

test('los controles reflejan la configuración declarada por metadata', async ({ page }) => {
  await gotoApp(page);
  const source = `;; webmips.config.forwarding = off
;; webmips.config.branchMode = delay-slot

        .text
        daddi $t0, $zero, 1
        halt
`;
  await page.locator('input[type=file]').setInputFiles({
    name: 'optimizaciones.s',
    mimeType: 'text/plain',
    buffer: Buffer.from(source),
  });
  await expect(page.locator('.statusline')).toContainText('Configuración del programa aplicada');
  await expect(forwardingButton(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(branchModeSelect(page)).toHaveValue('delay-slot');
});
