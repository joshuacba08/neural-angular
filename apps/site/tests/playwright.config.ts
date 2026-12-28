import { defineConfig } from '@playwright/test';

export default defineConfig({
  testMatch: '*.spec.ts',
  outputDir: '../../../tmp/blocks-test-results',
  timeout: 30_000,
  fullyParallel: true,
  workers: process.env.CI ? 4 : 6,
  reporter: 'list',
  use: {
    timezoneId: 'UTC',
    colorScheme: 'dark',
    contextOptions: { reducedMotion: 'reduce' },
  },
});
