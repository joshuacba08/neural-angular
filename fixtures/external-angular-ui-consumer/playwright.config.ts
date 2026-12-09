import { defineConfig } from '@playwright/test';

export default defineConfig({
  testMatch: 'consumer.spec.ts',
  outputDir: './test-results',
  timeout: 30_000,
  workers: 1,
  use: { timezoneId: 'UTC', colorScheme: 'dark' },
});
