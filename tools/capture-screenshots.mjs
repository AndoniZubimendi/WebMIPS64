// Genera las capturas de docs/capturas/ para el README.
// Uso: npm run docs:capturas (levanta Vite y Chromium automáticamente).

import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from '@playwright/test';

const host = '127.0.0.1';
const port = 5199;
const baseURL = `http://${host}:${port}`;
const outputDir = 'docs/capturas';

const viewports = [
  { name: 'desktop', width: 1280, height: 800, mobile: false },
  { name: 'mobile', width: 390, height: 844, mobile: true },
  { name: 'landscape', width: 844, height: 390, mobile: true },
];

async function waitForServer(timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(baseURL);
      if (response.ok) return;
    } catch {
      // Vite todavía no está escuchando.
    }
    await delay(250);
  }
  throw new Error(`Vite no respondió en ${baseURL}`);
}

const server = spawn('npx', ['vite', '--host', host, '--port', String(port), '--strictPort'], {
  cwd: 'packages/app',
  stdio: 'ignore',
  detached: true,
});

let browser;
try {
  await waitForServer();
  await mkdir(outputDir, { recursive: true });
  browser = await chromium.launch();

  for (const viewport of viewports) {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: 1,
      colorScheme: 'light',
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();

    await page.goto(baseURL);
    await page.getByLabel('Cargar ejemplo').selectOption('war');
    await page
      .locator('.statusline')
      .filter({ hasText: 'Ejemplo: war.s' })
      .waitFor({ timeout: 20_000 });
    await page.getByRole('button', { name: 'Ejecutar', exact: true }).click();
    await page.locator('.status-pill').filter({ hasText: 'Finalizado' }).waitFor({
      timeout: 30_000,
    });

    // Retroceder en la línea de tiempo deja varias instrucciones activas en el
    // editor y una grilla de ciclos corta, con los stalls de war.s visibles.
    for (let step = 0; step < 8; step++) {
      await page.getByRole('button', { name: 'Ciclo anterior', exact: true }).click();
      await page.waitForTimeout(80);
    }
    await page.locator('.cm-current-instruction').first().waitFor({ timeout: 2_000 });

    if (viewport.mobile) {
      await page.getByRole('button', { name: 'Máquina', exact: true }).click();
    }
    await page.getByRole('tab', { name: 'Ciclos', exact: true }).click();
    await page.locator('.cycles-view').waitFor();
    await page.locator('.machine-body').evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });

    await page.screenshot({
      path: `${outputDir}/${viewport.name}-ciclos.png`,
      fullPage: false,
    });

    await page.getByRole('tab', { name: 'Pipeline', exact: true }).click();
    await page.locator('.pipeline-svg').waitFor();
    if (!viewport.mobile) {
      await page.screenshot({
        path: `${outputDir}/${viewport.name}-pipeline.png`,
        fullPage: false,
      });
    }
    await context.close();
  }

  console.log(`Capturas generadas en ${outputDir}/`);
} finally {
  await browser?.close();
  if (server.pid) {
    try {
      process.kill(-server.pid, 'SIGTERM');
    } catch {
      // El servidor ya terminó.
    }
  }
}
