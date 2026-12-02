import { expect, type Page, type TestInfo } from '@playwright/test';

export function isMobileProject(testInfo: TestInfo): boolean {
  return testInfo.project.name === 'mobile';
}

export async function gotoApp(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.locator('.status-pill')).toHaveText('Listo', { timeout: 20_000 });
  await expect(page.getByRole('button', { name: 'Ejecutar', exact: true })).toBeEnabled();
}

export async function clickView(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name, exact: true }).click();
}

export async function showCode(page: Page): Promise<void> {
  await clickView(page, 'Código');
}

export async function showEditor(page: Page): Promise<void> {
  await clickView(page, 'Editor');
}

export async function showMachine(page: Page, testInfo: TestInfo): Promise<void> {
  if (isMobileProject(testInfo)) await clickView(page, 'Máquina');
}

export async function showEvents(page: Page): Promise<void> {
  await clickView(page, 'Eventos');
}

export async function showTerminal(page: Page): Promise<void> {
  await clickView(page, 'Terminal');
}

export async function openSettings(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Ajustes', exact: true }).click();
  await expect(page.locator('.settings-dialog')).toBeVisible();
}

export async function loadExample(page: Page, file: string): Promise<void> {
  await page.getByLabel('Cargar ejemplo').selectOption(file);
  await expect(page.locator('.statusline')).toContainText(`Ejemplo: ${file}.s`, {
    timeout: 20_000,
  });
}

export async function runAndWaitForHalt(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Ejecutar', exact: true }).click();
  await expect(page.locator('.status-pill')).toHaveText('Finalizado', { timeout: 30_000 });
}
