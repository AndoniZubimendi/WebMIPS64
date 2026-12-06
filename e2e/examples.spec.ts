import { expect, test } from './fixtures';
import { gotoApp, loadExample, runAndWaitForHalt, showEvents, showTerminal } from './helpers';

test('agrupa ejemplos y prácticas y carga un ejercicio', async ({ page }) => {
  await gotoApp(page);

  const select = page.getByLabel('Cargar ejemplo');
  await expect(select.locator('optgroup')).toHaveCount(4);
  await expect(select.locator('optgroup').nth(0)).toHaveAttribute('label', 'Ejemplos');
  await expect(select.locator('optgroup').nth(1)).toHaveAttribute('label', 'Práctica 4');
  await expect(select.locator('optgroup').nth(1).locator('option')).toHaveCount(10);
  await expect(select.locator('optgroup').nth(2)).toHaveAttribute('label', 'Práctica 5');
  await expect(select.locator('optgroup').nth(3)).toHaveAttribute('label', 'Práctica 6');

  await select.selectOption('p5-4-2-forwarding-loop');
  await expect(page.locator('.statusline')).toContainText('Ejemplo: p5-4-2-forwarding-loop.s', {
    timeout: 20_000,
  });
  await expect(page.locator('.cm-content')).toContainText('forwarding con lazos');
});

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
