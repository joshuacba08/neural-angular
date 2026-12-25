import { defineConfig } from '@playwright/test';

export default defineConfig({
  testMatch: '*.spec.ts',
  outputDir: './test-results',
  timeout: 30_000,
  fullyParallel: true,
  workers: process.env.CI ? 4 : 6,
  use: { timezoneId: 'UTC', colorScheme: 'dark' },
});
