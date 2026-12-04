import { randomUUID } from 'node:crypto';
import { expect, test } from './fixtures';
import { gotoApp, loadExample } from './helpers';

test('muestra el QR del enlace y actualiza el hash', async ({ page }) => {
  await gotoApp(page);
  await page.getByRole('button', { name: 'Mostrar código QR para compartir' }).click();

  const dialog = page.getByRole('dialog', { name: 'Compartir por QR' });
  await expect(dialog).toBeVisible();
  const image = dialog.locator('.qr-image');
  await expect(image).toBeVisible();
  await expect(image).toHaveAttribute('src', /^data:image\/svg\+xml/);
  await expect(page).toHaveURL(/#p=/);

  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await expect(dialog).toHaveCount(0);
});

test('genera QR para tux.s', async ({ page }) => {
  await gotoApp(page);
  await loadExample(page, 'tux');
  await page.getByRole('button', { name: 'Mostrar código QR para compartir' }).click();

  const dialog = page.getByRole('dialog', { name: 'Compartir por QR' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.qr-image')).toBeVisible({ timeout: 10_000 });
});

test('avisa cuando el programa es demasiado grande para un QR', async ({ page }) => {
  await gotoApp(page);
  const source = `; ${Array.from({ length: 300 }, () => randomUUID()).join(' ')}
.text
    daddi r1, r0, 1
    halt
`;
  await page.locator('input[type=file]').setInputFiles({
    name: 'grande.s',
    mimeType: 'text/plain',
    buffer: Buffer.from(source),
  });
  await expect(page.locator('.file-name')).toContainText('grande.s');

  await page.getByRole('button', { name: 'Mostrar código QR para compartir' }).click();
  const dialog = page.getByRole('dialog', { name: 'Compartir por QR' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('alert')).toContainText('demasiado grande');
  await expect(dialog.locator('.qr-image')).toHaveCount(0);
});
