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

  const mulCells = row('mul.d').locator('.cycle-cell');
  await expect(mulCells.filter({ hasText: 'WAR' })).toHaveCount(3);
  await expect(mulCells.nth(4)).toHaveText('ID');
  await expect(mulCells.nth(4)).not.toHaveClass(/cause/);
});

test('no muestra instrucciones que todavía no entraron al cauce', async ({ page }, testInfo) => {
  await gotoApp(page);
  await page.locator('input[type=file]').setInputFiles({
    name: 'cycles-inicio.s',
    mimeType: 'text/plain',
    buffer: Buffer.from(`.text
    daddi r1, r0, 1
    daddi r2, r0, 2
    daddi r3, r0, 3
    halt
`),
  });
  await expect(page.locator('.file-name')).toContainText('cycles-inicio.s');

  await page.getByRole('button', { name: 'Paso', exact: true }).click();
  await page.getByRole('button', { name: 'Paso', exact: true }).click();
  await showMachine(page, testInfo);
  await page.getByRole('tab', { name: 'Ciclos', exact: true }).click();

  await expect(page.locator('.cycles-heading .hint')).toHaveText(
    'Ciclo actual 2 · últimas 2 instrucciones',
  );
  await expect(page.locator('.cycle-head')).toHaveText(['1', '2']);
  await expect(page.locator('.cycles-row')).toHaveCount(2);
  await expect(page.locator('.cycles-row').filter({ hasText: 'daddi   r3' })).toHaveCount(0);
});
