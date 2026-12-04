import AxeBuilder from '@axe-core/playwright';
import type { AxeResults } from 'axe-core';
import { expect, test } from './fixtures';
import { gotoApp, openSettings, runAndWaitForHalt, showMachine } from './helpers';

function seriousViolations(results: AxeResults) {
  return results.violations
    .filter((violation) => violation.impact === 'critical' || violation.impact === 'serious')
    .map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      nodes: violation.nodes.map((node) => node.target),
    }));
}

test('la aplicación no tiene violaciones axe críticas o serias', async ({ page }) => {
  await gotoApp(page);
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(seriousViolations(results)).toEqual([]);
});

test('el modal de Ajustes no tiene violaciones axe críticas o serias', async ({ page }) => {
  await gotoApp(page);
  await openSettings(page);
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(seriousViolations(results)).toEqual([]);
});

test('el tema oscuro no tiene violaciones axe críticas o serias', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('webmips.settings.v1', JSON.stringify({ theme: 'dark' }));
  });
  await gotoApp(page);
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark');

  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(seriousViolations(results)).toEqual([]);
});

test('el diálogo de QR no tiene violaciones axe críticas o serias', async ({ page }) => {
  await gotoApp(page);
  await page.getByRole('button', { name: 'Mostrar código QR para compartir' }).click();
  await expect(page.getByRole('dialog', { name: 'Compartir por QR' })).toBeVisible();

  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(seriousViolations(results)).toEqual([]);
});

test('la interfaz en inglés no tiene violaciones axe críticas o serias', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('webmips.settings.v1', JSON.stringify({ language: 'en' }));
  });
  await page.goto('/');
  await expect(page.locator('.status-pill')).toHaveText('Ready', { timeout: 20_000 });
  await expect(page.getByRole('button', { name: 'Run', exact: true })).toBeEnabled();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(seriousViolations(results)).toEqual([]);
});

test('Ciclos y Pipeline con datos no tienen violaciones axe críticas o serias', async ({
  page,
}, testInfo) => {
  await gotoApp(page);
  await runAndWaitForHalt(page);
  await showMachine(page, testInfo);

  await page.getByRole('tab', { name: 'Ciclos', exact: true }).click();
  await expect(page.locator('.cycles-view')).toBeVisible();
  let results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(seriousViolations(results)).toEqual([]);

  await page.getByRole('tab', { name: 'Pipeline', exact: true }).click();
  await expect(page.locator('.pipeline-svg')).toBeVisible();
  results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(seriousViolations(results)).toEqual([]);
});
