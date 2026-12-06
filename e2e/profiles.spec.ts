import { expect, test } from './fixtures';
import { gotoApp, isMobileProject, openSettings } from './helpers';

test('cambia entre Programación y Pipeline sin reiniciar la simulación', async ({
  page,
}, testInfo) => {
  test.skip(isMobileProject(testInfo), 'En mobile el modo se cambia desde Ajustes');
  await gotoApp(page);

  const modebar = page.locator('.viewbar-mode');
  const dataTab = testInfo.project.name === 'desktop' ? 'Datos' : 'Registros';

  await expect(modebar.getByRole('button', { name: 'Programación', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('.editor-panel')).toBeVisible();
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
  await expect(page.locator('.terminal-panel')).toBeVisible();

  await page.getByRole('button', { name: 'Ciclo', exact: true }).click();
  const cycles = page.locator('.statusline span').nth(1);
  await expect(cycles).not.toHaveText('0 ciclos');
  const cyclesAfterStep = await cycles.textContent();

  await modebar.getByRole('button', { name: 'Pipeline', exact: true }).click();

  await expect(modebar.getByRole('button', { name: 'Pipeline', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('.code-panel')).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Ciclos', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.locator('.events-panel')).toBeVisible();
  if (testInfo.project.name === 'desktop') {
    await expect(page.getByRole('tab', { name: 'Datos', exact: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Registros', exact: true })).toHaveCount(0);
    await expect(page.getByRole('tab', { name: 'Memoria', exact: true })).toHaveCount(0);
    await page.getByRole('tab', { name: 'Datos', exact: true }).click();
    await expect(page.locator('.data-split-panel')).toBeVisible();
    await expect(page.locator('.data-registers-body')).toBeVisible();
    await expect(page.locator('.data-memory-body')).toBeVisible();
  } else {
    await expect(page.getByRole('tab', { name: 'Datos', exact: true })).toHaveCount(0);
    await expect(page.getByRole('tab', { name: 'Registros', exact: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Memoria', exact: true })).toBeVisible();
  }
  await expect(
    page.locator('.events-filter').getByRole('button', { name: 'Todo', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(cycles).toHaveText(cyclesAfterStep ?? '');

  await modebar.getByRole('button', { name: 'Programación', exact: true }).click();
  await expect(page.locator('.editor-panel')).toBeVisible();
  await expect(page.getByRole('tab', { name: dataTab, exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.locator('.terminal-panel')).toBeVisible();
});

test('persiste el modo y sus vistas al recargar', async ({ page }, testInfo) => {
  test.skip(isMobileProject(testInfo), 'La persistencia mobile se prueba en su propio caso');
  await gotoApp(page);

  await page
    .locator('.viewbar-mode')
    .getByRole('button', { name: 'Pipeline', exact: true })
    .click();
  await page.reload();
  await expect(page.locator('.status-pill')).toHaveText('Listo', { timeout: 20_000 });

  await expect(
    page.locator('.viewbar-mode').getByRole('button', { name: 'Pipeline', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.code-panel')).toBeVisible();
  await expect(page.locator('.events-panel')).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Ciclos', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

test('restablece el diseño del modo actual sin tocar el programa', async ({ page }, testInfo) => {
  test.skip(isMobileProject(testInfo), 'El botón vive en Ajustes; se cubre en mobile');
  await gotoApp(page);
  const dataTab = testInfo.project.name === 'desktop' ? 'Datos' : 'Registros';

  await page.getByRole('button', { name: 'Eventos', exact: true }).click();
  await expect(page.locator('.events-panel')).toBeVisible();

  await openSettings(page);
  await page.getByRole('button', { name: 'Restablecer diseño', exact: true }).click();
  await page.getByRole('button', { name: 'Cerrar ajustes' }).click();

  await expect(page.locator('.terminal-panel')).toBeVisible();
  await expect(page.getByRole('tab', { name: dataTab, exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.locator('.editor-panel')).toBeVisible();
});

test('en mobile cambia a Pipeline desde Ajustes y reordena la navegación', async ({
  page,
}, testInfo) => {
  test.skip(!isMobileProject(testInfo), 'Solo aplica al layout mobile');
  await gotoApp(page);

  await expect(page.locator('.editor-panel')).toBeVisible();
  await expect(page.locator('.bottom-nav button').first()).toHaveText('Editor');

  await openSettings(page);
  await page
    .locator('.settings-field')
    .filter({ hasText: 'Modo de uso' })
    .locator('select')
    .selectOption('pipeline');
  await page.getByRole('button', { name: 'Cerrar ajustes' }).click();

  await expect(page.locator('.machine-panel')).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Ciclos', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.locator('.bottom-nav button').first()).toHaveText('Máquina');

  await page.reload();
  await expect(page.locator('.status-pill')).toHaveText('Listo', { timeout: 20_000 });
  await expect(page.locator('.machine-panel')).toBeVisible();
  await expect(page.locator('.bottom-nav button').first()).toHaveText('Máquina');
});
