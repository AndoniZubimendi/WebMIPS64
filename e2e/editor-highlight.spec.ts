import { expect, test } from './fixtures';
import { gotoApp, showCode, showMachine } from './helpers';

const SOURCE = `.text
    daddi r1, r0, 1
    daddi r2, r0, 2
    halt
`;

test('resalta las instrucciones del ciclo actual con el color de su etapa', async ({ page }) => {
  await gotoApp(page);
  await page.locator('input[type=file]').setInputFiles({
    name: 'highlight.s',
    mimeType: 'text/plain',
    buffer: Buffer.from(SOURCE),
  });
  await expect(page.locator('.file-name')).toContainText('highlight.s');

  const highlighted = page.locator('.cm-current-instruction');
  const stage = (name: string) => page.locator(`.cm-current-instruction[data-stage="${name}"]`);

  await expect(highlighted).toHaveCount(0);

  await page.getByRole('button', { name: 'Paso', exact: true }).click();
  await expect(highlighted).toHaveCount(1);
  await expect(stage('IF')).toContainText('daddi r1');
  await expect(stage('IF')).toHaveAttribute('style', /--cm-current-color: #ffff00/);

  await page.getByRole('button', { name: 'Paso', exact: true }).click();
  await expect(highlighted).toHaveCount(2);
  await expect(stage('ID')).toContainText('daddi r1');
  await expect(stage('ID')).toHaveAttribute('style', /--cm-current-color: #00ffff/);
  await expect(stage('IF')).toContainText('daddi r2');
  await expect(stage('IF')).toHaveAttribute('style', /--cm-current-color: #ffff00/);

  await page.getByRole('button', { name: 'Paso', exact: true }).click();
  await expect(highlighted).toHaveCount(3);
  await expect(stage('EX')).toContainText('daddi r1');
  await expect(stage('EX')).toHaveAttribute('style', /--cm-current-color: #ff0000/);
  await expect(stage('ID')).toContainText('daddi r2');
  await expect(stage('IF')).toContainText('halt');

  await page.getByRole('button', { name: 'Paso', exact: true }).click();
  await expect(highlighted).toHaveCount(3);
  await expect(stage('MEM')).toContainText('daddi r1');
  await expect(stage('MEM')).toHaveAttribute('style', /--cm-current-color: #00ff00/);
  await expect(stage('EX')).toContainText('daddi r2');
  await expect(stage('ID')).toContainText('halt');

  await page.getByRole('button', { name: 'Paso', exact: true }).click();
  await expect(highlighted).toHaveCount(3);
  await expect(stage('WB')).toContainText('daddi r1');
  await expect(stage('WB')).toHaveAttribute('style', /--cm-current-color: #ff00ff/);
  await expect(stage('MEM')).toContainText('daddi r2');
  await expect(stage('EX')).toContainText('halt');
});

test('mantiene el editor alineado con la columna actual de ciclos', async ({ page }, testInfo) => {
  await gotoApp(page);
  await page.locator('input[type=file]').setInputFiles({
    name: 'highlight-align.s',
    mimeType: 'text/plain',
    buffer: Buffer.from(SOURCE),
  });
  await expect(page.locator('.file-name')).toContainText('highlight-align.s');

  await page.getByRole('button', { name: 'Paso', exact: true }).click();
  await page.getByRole('button', { name: 'Paso', exact: true }).click();

  const highlighted = page.locator('.cm-current-instruction');
  const stage = (name: string) => page.locator(`.cm-current-instruction[data-stage="${name}"]`);

  await expect(highlighted).toHaveCount(2);
  await expect(stage('ID')).toContainText('daddi r1');
  await expect(stage('IF')).toContainText('daddi r2');
  await expect(highlighted.filter({ hasText: 'halt' })).toHaveCount(0);

  await showMachine(page, testInfo);
  await page.getByRole('tab', { name: 'Ciclos', exact: true }).click();

  const row = (mnemonic: string) =>
    page.locator('.cycles-row').filter({ hasText: mnemonic }).first();

  await expect(page.locator('.cycles-row')).toHaveCount(2);
  await expect(row('daddi r1').locator('.cycle-cell')).toHaveText(['IF', 'ID']);
  await expect(row('daddi r2').locator('.cycle-cell')).toHaveText(['IF']);
  await expect(row('halt')).toHaveCount(0);

  await page.getByRole('tab', { name: 'Pipeline', exact: true }).click();
  const pipelineTitles = await page.locator('.pipeline-svg title').allTextContents();
  expect(pipelineTitles).toContain('ID: daddi r1, r0, 1 @ 0x0');
  expect(pipelineTitles).toContain('IF: daddi r2, r0, 2 @ 0x4');
  expect(pipelineTitles.some((title) => title.startsWith('EX: '))).toBe(false);

  await expect(page.locator('.statusline .mono')).toHaveText('0x00000004');

  await showCode(page);
  const currentRows = page.locator('.code-row.current-instruction');
  await expect(currentRows).toHaveCount(2);
  await expect(page.locator('.code-row.current-instruction[data-stage="ID"]')).toContainText(
    'daddi r1, r0, 1',
  );
  await expect(page.locator('.code-row.current-instruction[data-stage="IF"]')).toContainText(
    'daddi r2, r0, 2',
  );
  await expect(currentRows.filter({ hasText: 'halt' })).toHaveCount(0);
  await expect(page.locator('.code-row.pc')).toContainText('daddi r2, r0, 2');
});
