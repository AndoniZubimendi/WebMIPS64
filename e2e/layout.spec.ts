import { expect, test } from './fixtures';
import { clickView, gotoApp } from './helpers';

test('respeta el layout de cada viewport', async ({ page }, testInfo) => {
  await gotoApp(page);

  const viewbar = page.locator('.desktop-viewbar');
  const nav = page.locator('.bottom-nav');
  const footer = page.locator('.desktop-footer');

  const hasOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth > window.innerWidth ||
      document.documentElement.scrollHeight > window.innerHeight,
  );
  expect(hasOverflow).toBe(false);

  if (testInfo.project.name === 'mobile') {
    await expect(viewbar).toHaveCount(0);
    await expect(nav).toBeVisible();
    await expect(footer).toHaveCount(0);
    await expect(page.locator('.editor-panel')).toBeVisible();
    await expect(page.locator('.machine-panel')).toHaveCount(0);
    await expect(page.locator('.stats-summary-panel')).toHaveCount(0);

    const appbarBox = await page.locator('.appbar').boundingBox();
    expect(appbarBox?.height ?? 0).toBeLessThan(70);

    await clickView(page, 'Máquina');
    await expect(page.locator('.machine-panel')).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Registros', exact: true })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.getByRole('tab', { name: 'Stats', exact: true })).toBeVisible();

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
  await expect(footer).toBeVisible();
  await expect(footer.getByRole('link', { name: /Código en GitHub/ })).toHaveAttribute(
    'href',
    'https://github.com/AndoniZubimendi/WebMIPS64',
  );

  const editor = page.locator('.editor-panel');
  const machine = page.locator('.machine-panel');
  const side = page.locator('.terminal-panel');
  const stats = page.locator('.stats-summary-panel');

  await expect(editor).toBeVisible();
  await expect(machine).toBeVisible();
  await expect(side).toBeVisible();
  await expect(stats).toBeVisible();
  const dataTab = testInfo.project.name === 'desktop' ? 'Datos' : 'Registros';
  await expect(page.getByRole('tab', { name: dataTab, exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  if (testInfo.project.name === 'desktop') {
    await expect(page.locator('.data-split-panel')).toBeVisible();
    await expect(page.locator('.data-registers-body')).toBeVisible();
    await expect(page.locator('.data-memory-body')).toBeVisible();
  } else {
    await expect(page.locator('.data-split-panel')).toHaveCount(0);
  }

  const editorBox = await editor.boundingBox();
  const machineBox = await machine.boundingBox();
  const sideBox = await side.boundingBox();
  const statsBox = await stats.boundingBox();
  if (!editorBox || !machineBox || !sideBox || !statsBox) {
    throw new Error('Faltan paneles visibles');
  }

  expect(editorBox.x).toBeLessThan(machineBox.x);
  expect(sideBox.y).toBeLessThan(statsBox.y);

  if (testInfo.project.name === 'tablet') {
    expect(Math.abs(machineBox.x - sideBox.x)).toBeLessThan(2);
    expect(Math.abs(sideBox.x - statsBox.x)).toBeLessThan(2);
    expect(machineBox.y).toBeLessThan(sideBox.y);
  } else {
    expect(machineBox.x).toBeLessThan(sideBox.x);
    expect(Math.abs(sideBox.x - statsBox.x)).toBeLessThan(2);
  }

  await expect(page.locator('.stats-grid > div')).toHaveCount(12);
  await expect(page.getByRole('tab', { name: 'Stats', exact: true })).toHaveCount(0);
  await expect(page.locator('.file-name')).toContainText('Código');
  await expect(page.locator('.file-name')).toContainText('Datos');
});

test('redimensiona los paneles de escritorio y persiste el tamaño', async ({ page }, testInfo) => {
  await gotoApp(page);

  const handles = page.locator('.panel-resize-handle');
  if (testInfo.project.name === 'mobile') {
    await expect(handles).toHaveCount(0);
    return;
  }

  const editor = page.locator('.editor-panel');
  const before = await editor.boundingBox();
  const handle = handles.first();
  await expect(handle).toHaveAttribute('role', 'separator');
  const handleBox = await handle.boundingBox();
  if (!before || !handleBox) throw new Error('Faltan paneles o separador');

  await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(handleBox.x + 70, handleBox.y + handleBox.height / 2, { steps: 8 });
  await page.mouse.up();

  await expect
    .poll(async () => (await editor.boundingBox())?.width ?? 0)
    .toBeGreaterThan(before.width + 20);
  // El guardado del layout es debounced por la librería.
  await page.waitForTimeout(300);
  const resized = await editor.boundingBox();
  if (!resized) throw new Error('No se pudo medir el editor redimensionado');

  await page.reload();
  await expect(page.locator('.status-pill')).toHaveText('Listo', { timeout: 20_000 });
  const reloaded = await editor.boundingBox();
  if (!reloaded) throw new Error('No se pudo medir el editor tras recargar');
  expect(Math.abs(reloaded.width - resized.width)).toBeLessThan(10);
});
