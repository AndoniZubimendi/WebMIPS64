import AxeBuilder from '@axe-core/playwright';
import type { AxeResults } from 'axe-core';
import { expect, test } from './fixtures';
import { gotoApp, openSettings } from './helpers';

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
