import { expect, test } from './fixtures';
import { gotoApp, loadExample, runAndWaitForHalt, showMachine } from './helpers';

test('separa registros enteros y de punto flotante y filtra usados', async ({ page }, testInfo) => {
  await gotoApp(page);
  await loadExample(page, 'war');
  await runAndWaitForHalt(page);
  await showMachine(page, testInfo);
  await page.getByRole('tab', { name: 'Registros', exact: true }).click();

  await expect(page.getByRole('button', { name: 'Registros enteros' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('checkbox', { name: 'Solo usados' })).toBeChecked();
  await expect(page.locator('.reg-row')).toHaveCount(1);

  await page.getByRole('button', { name: 'Punto flotante' }).click();
  await expect(page.getByRole('button', { name: 'Punto flotante' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('.reg-row')).toHaveCount(5);

  await page.getByRole('checkbox', { name: 'Solo usados' }).uncheck();
  await expect(page.locator('.reg-row')).toHaveCount(32);

  await page.reload();
  await expect(page.locator('.status-pill')).toHaveText('Listo', { timeout: 20_000 });
  await showMachine(page, testInfo);
  await page.getByRole('tab', { name: 'Registros', exact: true }).click();
  await expect(page.getByRole('checkbox', { name: 'Solo usados' })).not.toBeChecked();
  await expect(page.locator('.reg-row')).toHaveCount(32);
});
