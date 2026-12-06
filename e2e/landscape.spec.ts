import { expect, test } from './fixtures';
import { gotoApp, loadExample, runAndWaitForHalt } from './helpers';

test('en landscape la vista de máquina conserva altura útil', async ({ page }) => {
  await gotoApp(page);
  await page.getByRole('button', { name: 'Máquina', exact: true }).click();
  await expect(page.locator('.machine-panel')).toBeVisible();
  await page.getByRole('tab', { name: 'Ciclos', exact: true }).click();

  await page.getByRole('button', { name: 'Final', exact: true }).click();
  await expect(page.locator('.status-pill')).toHaveText('Finalizado', {
    timeout: 20_000,
  });

  // La terminal se activa al imprimir; volver a Máquina para revisar los ciclos.
  await page.getByRole('button', { name: 'Máquina', exact: true }).click();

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

test('en landscape el gráfico de la terminal se ve completo', async ({ page }) => {
  await gotoApp(page);
  await loadExample(page, 'tux');
  await runAndWaitForHalt(page);
  await page.getByRole('button', { name: 'Terminal', exact: true }).click();

  const canvas = page.locator('.pixel-canvas');
  await expect(canvas).toBeVisible({ timeout: 10_000 });
  const panel = page.locator('.terminal-panel');
  const canvasBox = await canvas.boundingBox();
  const panelBox = await panel.boundingBox();
  if (!canvasBox || !panelBox) throw new Error('No se ve la terminal o su gráfico');

  expect(canvasBox.width).toBeGreaterThan(40);
  expect(canvasBox.height).toBeGreaterThan(40);
  expect(canvasBox.y + canvasBox.height).toBeLessThanOrEqual(panelBox.y + panelBox.height + 1);
});
