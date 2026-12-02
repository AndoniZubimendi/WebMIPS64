import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['packages/core/src/**/*.test.ts', 'packages/app/src/lib/**/*.test.ts'],
    testTimeout: 30000,
  },
});
