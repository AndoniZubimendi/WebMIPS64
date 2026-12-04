import { readFile } from 'node:fs/promises';
import { expect, test } from './fixtures';
import { gotoApp, showCode, showEditor } from './helpers';

const SOURCE = `.text
    daddi r1, r0, 7
    halt
`;

test.beforeEach(async ({ page }) => {
  // Forzar los fallbacks de input/download en Chromium headless.
  await page.addInitScript(() => {
    Object.defineProperty(window, 'showOpenFilePicker', {
      value: undefined,
      configurable: true,
    });
    Object.defineProperty(window, 'showSaveFilePicker', {
      value: undefined,
      configurable: true,
    });
    Object.defineProperty(navigator, 'share', {
      value: undefined,
      configurable: true,
    });
  });
});

test('abre un archivo, lo recuerda y lo descarga', async ({ page }) => {
  await gotoApp(page);

  const fileChooserPromise = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Abrir', exact: true }).click();
  const fileChooser = await fileChooserPromise;
  await fileChooser.setFiles({
    name: 'programa.s',
    mimeType: 'text/plain',
    buffer: Buffer.from(SOURCE),
  });

  await expect(page.locator('.file-name')).toContainText('programa.s');
  await expect(page.locator('.statusline')).toContainText('Archivo: programa.s');

  await showCode(page);
  await expect(page.locator('.code-list')).toContainText('daddi');

  await showEditor(page);
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('programa.s');
  const path = await download.path();
  if (!path) throw new Error('No se generó el archivo descargado');
  const text = await readFile(path, 'utf8');
  expect(text).toContain('daddi');

  await page.reload();
  await expect(page.locator('.status-pill')).toHaveText('Listo', { timeout: 20_000 });
  await showEditor(page);
  await expect(page.locator('.file-name')).toContainText('programa.s');
  await showCode(page);
  await expect(page.locator('.code-list')).toContainText('daddi');
});

test('comparte el programa por hash y lo recupera al recargar', async ({ page }) => {
  await gotoApp(page);
  await page.locator('input[type=file]').setInputFiles({
    name: 'compartir.s',
    mimeType: 'text/plain',
    buffer: Buffer.from(SOURCE),
  });
  await expect(page.locator('.file-name')).toContainText('compartir.s');

  await page.getByRole('button', { name: 'Compartir', exact: true }).click();
  const shareDialog = page.getByRole('dialog', { name: 'Compartir programa' });
  await expect(shareDialog).toBeVisible();
  await expect.poll(() => page.evaluate(() => location.hash)).toContain('#p=');
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();

  const sharedUrl = await page.evaluate(() => location.href);
  await page.evaluate(() => localStorage.removeItem('webmips.file.v1'));
  await page.goto(sharedUrl);
  await page.reload();

  await expect(page.locator('.status-pill')).toHaveText('Listo', { timeout: 20_000 });
  await showCode(page);
  await expect(page.locator('.code-list')).toContainText('daddi');
});

test('acepta un archivo arrastrado al editor', async ({ page }) => {
  await gotoApp(page);

  const dataTransfer = await page.evaluateHandle(() => new DataTransfer());
  await dataTransfer.evaluate((transfer, source) => {
    transfer.items.add(new File([source], 'drop.s', { type: 'text/plain' }));
  }, SOURCE);
  await page.locator('.editor-panel').dispatchEvent('drop', { dataTransfer });

  await expect(page.locator('.file-name')).toContainText('drop.s');
  await expect(page.locator('.statusline')).toContainText('Archivo: drop.s');
  await showCode(page);
  await expect(page.locator('.code-list')).toContainText('daddi');
});
