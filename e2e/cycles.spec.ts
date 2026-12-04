import { expect, test } from './fixtures';
import { gotoApp, loadExample, runAndWaitForHalt, showMachine } from './helpers';

test('no repite etapas y ordena los stalls de ID en ciclos', async ({ page }, testInfo) => {
  await gotoApp(page);
  await loadExample(page, 'war');
  await runAndWaitForHalt(page);
  await showMachine(page, testInfo);
  await page.getByRole('tab', { name: 'Ciclos', exact: true }).click();

  const row = (mnemonic: string) =>
    page.locator('.cycles-row').filter({ hasText: mnemonic }).first();

  await expect(row('halt').locator('.cycle-cell')).toHaveText([
    'IF',
    '',
    '',
    '',
    'ID',
    'EX',
    'MEM',
    'WB',
  ]);

  await expect(row('mul.d').locator('.cycle-cell')).toHaveText([
    'IF',
    'WAR',
    'WAR',
    'WAR',
    'ID',
    'M0',
    'M1',
    'M2',
    'M3',
    'M4',
    'M5',
    'M6',
    'MEM',
    'WB',
  ]);
});
