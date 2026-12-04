import { expect, test } from './fixtures';
import { gotoApp } from './helpers';

const SOURCE = `.text
    daddi r1, r0, 1
    halt
`;

test('resalta en el editor la instrucción actual con el color de su etapa', async ({ page }) => {
  await gotoApp(page);
  await page.locator('input[type=file]').setInputFiles({
    name: 'highlight.s',
    mimeType: 'text/plain',
    buffer: Buffer.from(SOURCE),
  });
  await expect(page.locator('.file-name')).toContainText('highlight.s');

  const highlighted = page.locator('.cm-current-instruction');
  await expect(highlighted).toContainText('daddi');
  await expect(highlighted).toHaveAttribute('style', /--cm-current-color: #ffff00/);

  await page.getByRole('button', { name: 'Paso', exact: true }).click();
  await expect(highlighted).toContainText('halt');
});
