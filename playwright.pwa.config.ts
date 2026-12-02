import { defineConfig } from '@playwright/test';

const port = 4181;
const baseURL = `http://127.0.0.1:${port}/WebMIPS64/`;

export default defineConfig({
  testDir: './e2e',
  testMatch: /pwa\.spec\.ts/,
  timeout: 120_000,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI
    ? [['github'], ['html', { open: 'never', outputFolder: 'playwright-report-pwa' }]]
    : [['list'], ['html', { open: 'never', outputFolder: 'playwright-report-pwa' }]],
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  webServer: {
    command:
      'VITE_BASE=/WebMIPS64/ npm run build:app && VITE_BASE=/WebMIPS64/ npm run preview:pwa',
    url: baseURL,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
