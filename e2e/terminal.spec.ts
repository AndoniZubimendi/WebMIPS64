import { expect, test } from './fixtures';
import { gotoApp, loadExample, runAndWaitForHalt, showTerminal } from './helpers';

test('limpia la vista de texto sin afectar la simulación', async ({ page }) => {
  await gotoApp(page);
  await runAndWaitForHalt(page);
  await showTerminal(page);

  const output = page.locator('.terminal-output');
  await expect(output).toContainText('Hola WebMIPS64!');

  await page.getByRole('button', { name: 'Limpiar texto', exact: true }).click();
  await expect(output).not.toContainText('Hola WebMIPS64!');
  await expect(page.locator('.terminal-cleared-hint')).toBeVisible();
  await expect(page.locator('.status-pill')).toHaveText('Finalizado');
});

test('permite borrar el último carácter antes de enviar', async ({ page }) => {
  await gotoApp(page);
  await loadExample(page, 'eco');

  await page.getByRole('button', { name: 'Ejecutar', exact: true }).click();
  await expect(page.locator('.status-pill')).toHaveText('Esperando entrada', {
    timeout: 20_000,
  });
  await showTerminal(page);

  const input = page.getByLabel('Valor');
  await input.fill('123');
  await page.getByRole('button', { name: 'Borrar último carácter' }).click();
  await expect(input).toHaveValue('12');

  await input.fill('123');
  await input.press('Backspace');
  await expect(input).toHaveValue('12');

  await input.fill('123');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(page.locator('.status-pill')).toHaveText('Finalizado', {
    timeout: 20_000,
  });
  await expect(page.locator('.terminal-output')).toContainText('123');
});

test('limpia la pantalla gráfica', async ({ page }) => {
  await gotoApp(page);
  await loadExample(page, 'tux');
  await runAndWaitForHalt(page);
  await showTerminal(page);

  await expect(page.locator('.pixel-canvas')).toBeVisible();
  await page.getByRole('button', { name: 'Limpiar gráficos', exact: true }).click();
  await expect(page.locator('.terminal-toolbar')).toContainText('Vista gráfica limpia');

  const allWhite = await page.locator('.pixel-canvas').evaluate((canvas) => {
    const element = canvas as HTMLCanvasElement;
    const context = element.getContext('2d');
    if (!context) return false;
    const data = context.getImageData(0, 0, element.width, element.height).data;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] !== 255 || data[i + 1] !== 255 || data[i + 2] !== 255) return false;
    }
    return true;
  });
  expect(allWhite).toBe(true);
});
