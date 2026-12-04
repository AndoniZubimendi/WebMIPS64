import { expect, test } from './fixtures';
import { clickView, gotoApp } from './helpers';

test('respeta el layout de cada viewport', async ({ page }, testInfo) => {
  await gotoApp(page);

  const viewbar = page.locator('.desktop-viewbar');
  const nav = page.locator('.bottom-nav');

  const hasOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth > window.innerWidth ||
      document.documentElement.scrollHeight > window.innerHeight,
  );
  expect(hasOverflow).toBe(false);

  if (testInfo.project.name === 'mobile') {
    await expect(viewbar).toHaveCount(0);
    await expect(nav).toBeVisible();
    await expect(page.locator('.editor-panel')).toBeVisible();
    await expect(page.locator('.machine-panel')).toHaveCount(0);

    const appbarBox = await page.locator('.appbar').boundingBox();
    expect(appbarBox?.height ?? 0).toBeLessThan(70);

    await clickView(page, 'Máquina');
    await expect(page.locator('.machine-panel')).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Ciclos', exact: true })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    await clickView(page, 'Terminal');
    await expect(page.locator('.terminal-panel')).toBeVisible();

    await clickView(page, 'Ajustes');
    await expect(page.locator('.settings-dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Cerrar ajustes' }).click();
    await expect(page.locator('.settings-dialog')).toHaveCount(0);
    return;
  }

  await expect(viewbar).toBeVisible();
  await expect(nav).toHaveCount(0);

  const editor = page.locator('.editor-panel');
  const machine = page.locator('.machine-panel');
  const side = page.locator('.terminal-panel');

  await expect(editor).toBeVisible();
  await expect(machine).toBeVisible();
  await expect(side).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Ciclos', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );

  const editorBox = await editor.boundingBox();
  const machineBox = await machine.boundingBox();
  const sideBox = await side.boundingBox();
  if (!editorBox || !machineBox || !sideBox) throw new Error('Faltan paneles visibles');

  expect(editorBox.x).toBeLessThan(machineBox.x);

  if (testInfo.project.name === 'tablet') {
    expect(Math.abs(machineBox.x - sideBox.x)).toBeLessThan(2);
    expect(machineBox.y).toBeLessThan(sideBox.y);
  } else {
    expect(machineBox.x).toBeLessThan(sideBox.x);
  }
});
