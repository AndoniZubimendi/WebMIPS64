import { expect, test } from './fixtures';
import { gotoApp, openSettings, showMachine } from './helpers';

test('cambia la paleta de etapas en vivo, sin reiniciar, y la persiste', async ({
  page,
}, testInfo) => {
  await gotoApp(page);
  const cycles = page.locator('.statusline span').nth(1);

  await page.getByRole('button', { name: 'Ciclo', exact: true }).click();
  await expect(cycles).not.toHaveText('0 ciclos');
  const afterStep = await cycles.textContent();
  await expect(page.locator('.cm-current-instruction[data-stage="IF"]')).toHaveAttribute(
    'style',
    /--cm-current-color: #ffff00/,
  );

  await openSettings(page);
  const palette = page.getByRole('combobox', { name: 'Paleta de etapas' });
  await expect(palette).toHaveValue('classic');
  await palette.selectOption('tol');
  await expect(palette).toHaveValue('tol');
  await expect(page.locator('.palette-preview').getByText('IF', { exact: true })).toHaveCSS(
    'background-color',
    'rgb(136, 204, 238)',
  );
  await page.getByRole('button', { name: 'Cerrar ajustes' }).click();

  await expect(cycles).toHaveText(afterStep ?? '');
  await expect(page.locator('.cm-current-instruction[data-stage="IF"]')).toHaveAttribute(
    'style',
    /--cm-current-color: #88CCEE/,
  );

  await page.getByRole('button', { name: 'Ciclo', exact: true }).click();
  await showMachine(page, testInfo);
  await page.getByRole('tab', { name: 'Ciclos', exact: true }).click();
  await expect(
    page.locator('.cycles-row').filter({ hasText: 'lui' }).first().locator('.cycle-cell').first(),
  ).toHaveCSS('background-color', 'rgb(136, 204, 238)');

  await page.getByRole('tab', { name: 'Pipeline', exact: true }).click();
  await expect(page.locator('.pipeline-svg rect[fill="#88CCEE"]')).toHaveCount(1);

  await page.reload();
  await expect(page.locator('.status-pill')).toHaveText('Listo', { timeout: 20_000 });
  await openSettings(page);
  await expect(page.getByRole('combobox', { name: 'Paleta de etapas' })).toHaveValue('tol');
});

test('la paleta IBM actualiza los colores de las etapas', async ({ page }) => {
  await gotoApp(page);
  await openSettings(page);
  await page.getByRole('combobox', { name: 'Paleta de etapas' }).selectOption('ibm');
  await page.getByRole('button', { name: 'Cerrar ajustes' }).click();

  await page.getByRole('button', { name: 'Ciclo', exact: true }).click();
  await expect(page.locator('.cm-current-instruction[data-stage="IF"]')).toHaveAttribute(
    'style',
    /--cm-current-color: #648FFF/,
  );
});
