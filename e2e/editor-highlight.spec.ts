import { expect, test } from './fixtures';
import { gotoApp } from './helpers';

const SOURCE = `.text
    daddi r1, r0, 1
    daddi r2, r0, 2
    halt
`;

test('resalta todas las instrucciones del cauce con el color de su etapa', async ({ page }) => {
  await gotoApp(page);
  await page.locator('input[type=file]').setInputFiles({
    name: 'highlight.s',
    mimeType: 'text/plain',
    buffer: Buffer.from(SOURCE),
  });
  await expect(page.locator('.file-name')).toContainText('highlight.s');

  const highlighted = page.locator('.cm-current-instruction');
  const stage = (name: string) => page.locator(`.cm-current-instruction[data-stage="${name}"]`);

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
