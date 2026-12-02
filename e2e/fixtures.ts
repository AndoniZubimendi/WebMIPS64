import { test as base, expect } from '@playwright/test';

/**
 * Fixture automático: falla el test si la app emite errores de consola o
 * excepciones no capturadas. El 404 de favicon se evita con el icono inline
 * de `index.html`.
 */
export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      page.on('pageerror', (error) => errors.push(String(error)));
      await use(errors);
      expect(errors, 'La app no debe emitir errores de consola').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect } from '@playwright/test';
