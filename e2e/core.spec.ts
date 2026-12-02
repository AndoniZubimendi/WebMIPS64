import { expect, test } from './fixtures';
import {
  gotoApp,
  isMobileProject,
  loadExample,
  runAndWaitForHalt,
  showCode,
  showMachine,
  showTerminal,
} from './helpers';

test('ensambla y ejecuta el programa de bienvenida', async ({ page }) => {
  await gotoApp(page);

  await page.getByRole('button', { name: 'Ensamblar', exact: true }).click();
  await expect(page.locator('.status-pill')).toHaveText('Ensamblado');

  await runAndWaitForHalt(page);
  await showTerminal(page);

  await expect(page.locator('.terminal-output')).toContainText('Hola WebMIPS64!');
});

test('paso, multi-paso y máquina del tiempo', async ({ page }) => {
  await gotoApp(page);

  const cycles = page.locator('.statusline span').nth(1);
  await expect(cycles).toHaveText('0 ciclos');

  await page.getByRole('button', { name: 'Paso', exact: true }).click();
  await expect(cycles).not.toHaveText('0 ciclos');
  const afterStep = (await cycles.textContent()) ?? '';

  await page.getByRole('button', { name: /^\+\d+$/ }).click();
  await expect(cycles).not.toHaveText(afterStep);

  await page.getByRole('button', { name: 'Ciclo anterior', exact: true }).click();
  await expect(page.locator('.status-pill')).toContainText('Ciclo');

  await page.getByRole('button', { name: 'Ciclo siguiente', exact: true }).click();
  await expect(page.locator('.status-pill')).toContainText('Ciclo');

  const slider = page.getByLabel('Posición en el historial');
  await expect(slider).toBeEnabled();
  await slider.evaluate((element) => {
    const input = element as HTMLInputElement;
    input.value = '0';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expect(page.locator('.status-pill')).toContainText('Ciclo');
});

test('alterna breakpoints desde la vista de código', async ({ page }) => {
  await gotoApp(page);
  await showCode(page);

  const breakpoint = page.locator('.code-bp').first();
  await expect(breakpoint).toHaveAttribute('aria-pressed', 'false');
  await breakpoint.click();
  await expect(breakpoint).toHaveAttribute('aria-pressed', 'true');
  await breakpoint.click();
  await expect(breakpoint).toHaveAttribute('aria-pressed', 'false');
});

test('lee entrada de terminal y la imprime', async ({ page }) => {
  await gotoApp(page);
  await loadExample(page, 'eco');

  await page.getByRole('button', { name: 'Ejecutar', exact: true }).click();
  await expect(page.locator('.status-pill')).toHaveText('Esperando entrada', {
    timeout: 20_000,
  });

  await showTerminal(page);
  const input = page.getByLabel('Valor');
  await input.fill('42');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();

  await expect(page.locator('.status-pill')).toHaveText('Finalizado', {
    timeout: 20_000,
  });
  await expect(page.locator('.terminal-output')).toContainText('42');
});

test('muestra registros y memoria después de ejecutar', async ({ page }, testInfo) => {
  await gotoApp(page);
  await runAndWaitForHalt(page);
  await showMachine(page, testInfo);

  await page.getByRole('tab', { name: 'Registros', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Registros enteros' })).toBeVisible();
  const a0 = page.locator('.reg-row').filter({ hasText: '$a0' });
  await expect(a0).toContainText('000000000000000f');

  await page.getByRole('tab', { name: 'Memoria', exact: true }).click();
  await expect(page.locator('.mem-row').first()).toBeVisible();
  if (isMobileProject(testInfo)) {
    await expect(page.getByRole('checkbox', { name: 'Solo escritas' })).toBeVisible();
  }
});

test('separa la vista de ciclos de la de pipeline', async ({ page }, testInfo) => {
  await gotoApp(page);
  await runAndWaitForHalt(page);
  await showMachine(page, testInfo);

  await page.getByRole('tab', { name: 'Ciclos', exact: true }).click();
  await expect(page.locator('.cycles-view')).toBeVisible();
  await expect(page.locator('.pipeline-svg')).toHaveCount(0);

  await page.getByRole('tab', { name: 'Pipeline', exact: true }).click();
  await expect(page.locator('.pipeline-svg')).toBeVisible();
  await expect(page.locator('.cycles-view')).toHaveCount(0);
});
