import { defineConfig } from '@playwright/test';

const port = 5173;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './e2e',
  testIgnore: /pwa\.spec\.ts/,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      testMatch: /.*\.spec\.ts/,
      testIgnore: [/pwa\.spec\.ts/, /landscape\.spec\.ts/],
      use: { viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'tablet',
      testMatch: /layout\.spec\.ts/,
      testIgnore: [/pwa\.spec\.ts/, /landscape\.spec\.ts/],
      use: { viewport: { width: 1000, height: 800 } },
    },
    {
      name: 'mobile',
      testMatch: /.*\.spec\.ts/,
      testIgnore: [/pwa\.spec\.ts/, /landscape\.spec\.ts/],
      use: {
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      },
    },
    {
      name: 'landscape',
      testMatch: /landscape\.spec\.ts/,
      use: {
        viewport: { width: 844, height: 390 },
        hasTouch: true,
        isMobile: true,
      },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
