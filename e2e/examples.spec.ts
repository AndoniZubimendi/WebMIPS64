import { expect, test } from './fixtures';
import { gotoApp, loadExample, runAndWaitForHalt, showEvents, showTerminal } from './helpers';

test('el ejemplo stall genera eventos de atasco', async ({ page }) => {
  await gotoApp(page);
  await loadExample(page, 'stall');
  await runAndWaitForHalt(page);
  await showEvents(page);

  await expect(page.locator('.event-header')).toBeVisible();
  await expect(page.locator('.event-header')).toContainText('Ciclo');
  await expect(page.locator('.event-header')).toContainText('Evento');
  await expect(page.locator('.event-header')).toContainText('Etapa');
  await expect(page.locator('.event-header')).toContainText('Registro');
  await expect(page.locator('.event-row').first()).toBeVisible();
  await expect(page.locator('.event-row')).not.toHaveCount(0);
});

test('el ejemplo tux dibuja la pantalla gráfica', async ({ page }) => {
  await gotoApp(page);
  await loadExample(page, 'tux');
  await runAndWaitForHalt(page);
  await showTerminal(page);

  await expect(page.locator('.pixel-canvas')).toBeVisible({ timeout: 10_000 });
});
